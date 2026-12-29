import React, { useMemo, useRef, useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { toast } from 'react-toastify'
import axios from 'axios'

import html2canvas from 'html2canvas'
import { jsPDF } from 'jspdf'
import logopng from '../../assets/logo.png'
import styles from '../IFL Finance/WesternFinance.module.css'
import quickStyles from '../../components/au small finance/Ausmallfinanceform.module.css'
import StageCalculater from '../../components/stage calculater/StageCalculater'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

export default function LandTFinanceFinalReport() {
  const location = useLocation()
  const [formData, setFormData] = useState(() => location.state?.formData ?? {})
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [savedReportId, setSavedReportId] = useState(null)
  const reportRef = useRef(null)

  useEffect(() => {
    console.log('=== FINAL REPORT LOADED ===');
    console.log('Location state:', location.state);
    console.log('Form data from state:', location.state?.formData);
    console.log('Number of fields received:', Object.keys(location.state?.formData || {}).length);

    if (location.state?.formData && Object.keys(location.state.formData).length > 0) {
      console.log('Setting form data in final report...');
      console.log('Sample fields from navigation:', {
        applicantsName: location.state.formData.applicantsName,
        dateOfTechnicalInitiation: location.state.formData.dateOfTechnicalInitiation,
        proposalIdApplicationNo: location.state.formData.proposalIdApplicationNo
      });
      // FIXED: Replace entire formData instead of merging
      setFormData(location.state.formData);
      console.log('Form data set successfully');
    } else {
      console.warn('⚠️ No form data received from navigation state');
    }
  }, [location.state])

  const pdfFileName = useMemo(() => {
    const safe = (v) =>
      String(v || '')
        .trim()
        .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
        .replace(/\s+/g, '_')
        .slice(0, 60)

    const date = new Date()
    const yyyy = String(date.getFullYear())
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')

    const base =
      safe(formData.proposalIdApplicationNo) ||
      safe(formData.applicantsName) ||
      `report_${yyyy}${mm}${dd}`

    return `TECHNICAL_VALUATION_${base}_${yyyy}${mm}${dd}.pdf`
  }, [formData.applicantsName, formData.proposalIdApplicationNo])

  // Save report to MongoDB
  const handleSaveReport = async () => {
    if (isSaving) return;

    setIsSaving(true);
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        toast.error('Please login to save the report');
        return;
      }

      const reportData = {
        ...formData,
        status: 'draft',
        assignedTo: 'office-engineer',
        workflowStage: 'office-engineer'
      };

      let response;
      // Get formId from location state or savedReportId
      const formId = location.state?.formId || savedReportId;

      if (!formId) {
        toast.error('No form ID found. Please start from the form page.');
        return;
      }

      // Update the existing form with final report data
      response = await axios.put(
        `${API_BASE_URL}/ausmall-finance-form/${formId}`,
        reportData
      );

      setSavedReportId(formId);
      toast.success('Final Report saved successfully!');

      console.log('Report saved:', response.data);
    } catch (error) {
      console.error('Error saving report:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to save report';
      toast.error(`Save failed: ${errorMessage}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Helper: prepare a cloned table element for clean PDF rendering
  const prepareTableClone = (tableEl, clonedDoc) => {
    // Hide buttons
    clonedDoc.querySelectorAll('button').forEach(btn => { btn.style.display = 'none' })
    // Hide file inputs & their empty containers
    tableEl.querySelectorAll('input[type="file"]').forEach(input => {
      const parent = input.parentElement
      if (parent && !parent.querySelector('img')) {
        parent.style.display = 'none'
      } else {
        input.style.display = 'none'
      }
    })
    // Hide upload labels
    tableEl.querySelectorAll('label').forEach(label => {
      const f = label.getAttribute('for') || ''
      if (f.includes('Upload') || f.includes('photo') || f.includes('Photo') || label.textContent.includes('Upload')) {
        label.style.display = 'none'
      }
    })
    // Remove rows that only have empty file inputs (no photo uploaded)
    const rowsToRemove = []
    tableEl.querySelectorAll('tr').forEach(row => {
      const hasFile = row.querySelector('input[type="file"]')
      const hasPhotoLabel = row.querySelector('label[for*="photo"], label[for*="Photo"]')
      if (hasFile || hasPhotoLabel) {
        const imgs = row.querySelectorAll('img')
        let valid = false
        imgs.forEach(img => { if (img.src && img.src !== '' && img.src !== 'null' && !img.src.includes('logo')) valid = true })
        if (!valid) rowsToRemove.push(row)
      }
    })
    rowsToRemove.forEach(row => row.parentNode && row.parentNode.removeChild(row))

    // Style table & cells
    tableEl.style.backgroundColor = '#ffffff'
    tableEl.style.borderCollapse = 'collapse'
    tableEl.style.width = '100%'
    tableEl.style.margin = '0'
    tableEl.style.padding = '0'
    tableEl.querySelectorAll('td, th').forEach(cell => {
      cell.style.backgroundColor = '#ffffff'
      cell.style.color = '#000000'
      cell.style.border = '1px solid #000000'
      cell.style.padding = '8px'
    })
    // Replace inputs with spans
    tableEl.querySelectorAll('input:not([type="file"]), textarea, select').forEach(input => {
      const value = input.value || input.getAttribute('value') || ''
      const span = clonedDoc.createElement('span')
      span.textContent = value
      span.style.cssText = 'display:inline-block;width:100%;padding:4px 6px;font-family:Arial,sans-serif;font-size:13px;font-weight:500;color:#000;background:#fff;border:none;box-sizing:border-box;line-height:1.4;white-space:pre-wrap;word-break:break-word;'
      input.parentNode.replaceChild(span, input)
    })
    // Fix colors on all visible elements
    tableEl.querySelectorAll('label, h1, h2, h3, h4, h5, h6, p, span, div').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color || el.style.color === 'transparent') el.style.color = '#000000'
      el.style.opacity = '1'
      el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('name').forEach(el => {
      if (el.style.display === 'none') return
      if (!el.style.color) el.style.color = 'green'
      el.style.opacity = '1'
      el.style.visibility = 'visible'
    })
    tableEl.querySelectorAll('img').forEach(img => {
      img.style.display = 'block'
      img.style.visibility = 'visible'
      img.style.opacity = '1'
      if (img.dataset.fixed) {
        // html2canvas does not support object-fit, so lay out the "contain" fit with explicit pixel sizes
        const boxW = parseFloat(img.dataset.boxw)
        const nw = parseFloat(img.dataset.nw)
        const nh = parseFloat(img.dataset.nh)
        const boxH = 300
        if (boxW && nw && nh) {
          const scale = Math.min(boxW / nw, boxH / nh)
          const w = nw * scale
          const h = nh * scale
          img.style.width = `${w}px`
          img.style.height = `${h}px`
          img.style.maxWidth = 'none'
          img.style.objectFit = 'fill'
          img.style.margin = `${(boxH - h) / 2 + 10}px 0 0 ${(boxW - w) / 2}px`
          img.style.backgroundColor = 'transparent'
          const wrap = img.parentElement
          if (wrap) {
            wrap.style.height = `${boxH + 10}px`
            wrap.style.overflow = 'hidden'
          }
        }
        return
      }
      img.style.maxWidth = '100%'
      img.style.height = 'auto'
    })
    // Fix caption styles
    tableEl.querySelectorAll('caption').forEach(caption => {
      caption.style.display = 'table-caption'
      caption.style.captionSide = 'top'
      caption.style.backgroundColor = '#ffffff'
      caption.style.padding = '0'
      caption.style.margin = '0'
      caption.style.border = 'none'
      caption.style.width = '100%'
      caption.style.textAlign = 'center'
    })
  }

  const handleDownloadPdf = async () => {
    if (!reportRef.current || isDownloadingPdf) return
    setIsDownloadingPdf(true)
    try {
      const prevScrollX = window.scrollX
      const prevScrollY = window.scrollY
      window.scrollTo(0, 0)
      await new Promise((r) => setTimeout(r, 600))

      // Collect all top-level tables inside the report wrapper
      const allTables = Array.from(reportRef.current.querySelectorAll(':scope > table'))

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true, precision: 16 })
      const pageWidth = pdf.internal.pageSize.getWidth()   // 210mm
      const pageHeight = pdf.internal.pageSize.getHeight() // 297mm
      const margin = 8
      const contentWidthMm = pageWidth - margin * 2        // 194mm
      const contentHeightMm = pageHeight - margin * 2      // 281mm

      let pageIndex = 0

      // True when a canvas region has (almost) no visible content — only whitespace or a stray border line
      const isRegionBlank = (canvas, y, h) => {
        const ctx = canvas.getContext('2d')
        const { data, width } = ctx.getImageData(0, y, canvas.width, h)
        let inkRows = 0
        for (let row = 0; row < h; row++) {
          const base = row * width * 4
          for (let x = 0; x < width; x += 2) {
            const i = base + x * 4
            if (data[i] < 240 || data[i + 1] < 240 || data[i + 2] < 240) { inkRows++; break }
          }
        }
        return inkRows <= 8
      }

      for (let ti = 0; ti < allTables.length; ti++) {
        const tableEl = allTables[ti]

        // Skip photo tables that have no uploaded images
        const hasAnyImage = tableEl.querySelector('img[src]')
        const hasOnlyFileInputs = !hasAnyImage && tableEl.querySelectorAll('input[type="file"]').length > 0 && tableEl.querySelectorAll('tr').length <= 3
        if (hasOnlyFileInputs) continue

        // Record each fixed-size photo's box width and natural size for the clone
        tableEl.querySelectorAll('img[data-fixed]').forEach(img => {
          img.dataset.boxw = img.clientWidth
          img.dataset.nw = img.naturalWidth
          img.dataset.nh = img.naturalHeight
        })

        // Render this table to canvas using html2canvas
        const tableCanvas = await html2canvas(tableEl, {
          scale: 1.5,
          useCORS: true,
          allowTaint: false,
          backgroundColor: '#ffffff',
          logging: false,
          scrollX: 0,
          scrollY: -window.scrollY,
          windowWidth: tableEl.scrollWidth,
          windowHeight: tableEl.scrollHeight,
          width: tableEl.scrollWidth,
          height: tableEl.scrollHeight,
          imageTimeout: 15000,
          removeContainer: true,
          foreignObjectRendering: false,
          onclone: (clonedDoc, clonedEl) => {
            clonedEl.style.margin = '0'
            clonedEl.style.padding = '0'
            prepareTableClone(clonedEl, clonedDoc)
          },
        })

        if (!tableCanvas.width || !tableCanvas.height) continue
        if (isRegionBlank(tableCanvas, 0, tableCanvas.height)) continue

        // mm per canvas pixel ratio for this table
        const pxPerMm = tableCanvas.width / contentWidthMm
        const tableHeightMm = tableCanvas.height / pxPerMm

        if (tableHeightMm <= contentHeightMm * 1.08) {
          // ---- Table fits on one page (shrink slightly if it overflows by a small amount, to avoid a near-empty extra page) ----
          if (pageIndex > 0) pdf.addPage()
          const imgData = tableCanvas.toDataURL('image/jpeg', 0.75)
          const fit = Math.min(1, contentHeightMm / tableHeightMm)
          const drawW = contentWidthMm * fit
          const drawH = tableHeightMm * fit
          pdf.addImage(imgData, 'JPEG', margin + (contentWidthMm - drawW) / 2, margin, drawW, drawH, undefined, 'FAST')
          pageIndex++
        } else {
          // ---- Table is taller than one page — slice it ----
          const pageSlicePx = Math.floor(contentHeightMm * pxPerMm)
          const sliceCanvas = document.createElement('canvas')
          sliceCanvas.width = tableCanvas.width
          const sliceCtx = sliceCanvas.getContext('2d', { alpha: false })
          let renderedPx = 0

          while (renderedPx < tableCanvas.height) {
            const remaining = tableCanvas.height - renderedPx
            const slicePx = Math.min(pageSlicePx, remaining)
            // Skip a blank slice (only whitespace/border) that would create an extra blank page
            if (isRegionBlank(tableCanvas, renderedPx, slicePx)) { renderedPx += slicePx; continue }
            sliceCanvas.height = slicePx
            sliceCtx.fillStyle = '#ffffff'
            sliceCtx.fillRect(0, 0, sliceCanvas.width, slicePx)
            sliceCtx.drawImage(tableCanvas, 0, renderedPx, tableCanvas.width, slicePx, 0, 0, tableCanvas.width, slicePx)
            const imgData = sliceCanvas.toDataURL('image/jpeg', 0.75)
            const sliceHeightMm = slicePx / pxPerMm
            if (pageIndex > 0) pdf.addPage()
            pdf.addImage(imgData, 'JPEG', margin, margin, contentWidthMm, sliceHeightMm, undefined, 'FAST')
            renderedPx += slicePx
            pageIndex++
          }
        }
      }

      if (pageIndex === 0) {
        toast.error('Could not capture the report. Please try again.')
        return
      }

      pdf.save(pdfFileName)
      toast.success(`PDF downloaded successfully! (${pageIndex} pages)`)
      window.scrollTo(prevScrollX, prevScrollY)
    } catch (err) {
      console.error('PDF export failed:', err)
      const message = err instanceof Error ? err.message : typeof err === 'string' ? err : 'Unknown error'
      toast.error(`PDF generation failed: ${message}`)
      alert(`PDF Error: ${message}\nCheck console for details`)
    } finally {
      setIsDownloadingPdf(false)
    }
  }

  const handleChange = (e) => {
    const target = e.target;
    const { name, type, value, files, checked } = target;

    if (!name) return;

    if (type === 'file') {
      const file = files?.[0] || null;
      setFormData((prev) => ({ ...prev, [name]: file }));
      return;
    }

    if (type === 'checkbox') {
      setFormData((prev) => ({ ...prev, [name]: checked }));
      return;
    }

    // Auto-calculate Forced Sale Value (80% of Total Fair Market Value)
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // ── Valuation table: Amount = Area × Rate ─────────────────────────────
      const valPairs = [
        ['LT_Land_Area', 'LT_Land_Rate', 'LT_Land_Amt'],
        ['LT_GF_Area', 'LT_GF_Rate', 'LT_GF_Amt'],
        ['LT_FF_Area', 'LT_FF_Rate', 'LT_FF_Amt'],
        ['LT_SF_Area', 'LT_SF_Rate', 'LT_SF_Amt'],
        ['LT_TF_Area', 'LT_TF_Rate', 'LT_TF_Amt'],
      ];
      valPairs.forEach(([aKey, rKey, vKey]) => {
        if (name === aKey || name === rKey) {
          const aRaw = name === aKey ? value : prev[aKey];
          const rRaw = name === rKey ? value : prev[rKey];
          const hasInput = (aRaw !== '' && aRaw != null) || (rRaw !== '' && rRaw != null);
          const a = parseFloat(aRaw) || 0;
          const r = parseFloat(rRaw) || 0;
          updated[vKey] = hasInput ? (a * r).toFixed(2) : '';
        }
      });

      // ── Valuation Total = sum of all Amount fields ─────────────────────────
      const amtKeys = ['LT_Land_Amt', 'LT_GF_Amt', 'LT_FF_Amt', 'LT_SF_Amt', 'LT_TF_Amt'];
      if (amtKeys.includes(name) || valPairs.some(([a, r]) => name === a || name === r)) {
        const total = amtKeys.reduce((sum, k) => sum + (parseFloat(updated[k] ?? prev[k]) || 0), 0);
        updated.LT_Total_Amt = total.toFixed(2);
      }

      // When TotalFairMarketValue changes (for Flat/Shop/Office)
      if (name === 'TotalFairMarketValue') {
        const totalFairMarketValue = parseFloat(value) || 0;
        if (totalFairMarketValue > 0) {
          const forcedSaleValue = totalFairMarketValue * 0.8;
          updated.ForcedSaleValue = forcedSaleValue.toFixed(2);
        } else {
          updated.ForcedSaleValue = '';
        }
      }

      // When TotalFairMarketValues changes — Distress (80%) + Realizable (90%)
      if (name === 'TotalFairMarketValues') {
        const fmv = parseFloat(value) || 0;
        updated.LT_Distress80 = fmv > 0 ? (fmv * 0.80).toFixed(2) : '';
        updated.LT_Realizable90 = fmv > 0 ? (fmv * 0.90).toFixed(2) : '';
        // keep legacy ForcedSaleValue in sync too
        updated.ForcedSaleValue = fmv > 0 ? (fmv * 0.80).toFixed(2) : '';
      }

      return updated;
    });
  };

  const handleFileChange = (e) => {
    const { name } = e.target;
    const file = e.target.files?.[0];
    if (file) {
      // Convert file to base64 data URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData((prev) => ({ ...prev, [name]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeletePhoto = (photoName) => {
    setFormData((prev) => ({ ...prev, [photoName]: null }));
  };


  // Extract values from formData
  const nameOfvaluationAgency = formData.nameOfvaluationAgency || '';
  const dateOfTechnicalInitiation = formData.dateOfTechnicalInitiation || '';
  const applicantsName = formData.applicantsName || '';
  const dateOfSiteVisit = formData.dateOfSiteVisit || '';
  const requestFrom = formData.requestFrom || '';
  const dateOfReportRelease = formData.dateOfReportRelease || '';
  const proposalIdApplicationNo = formData.proposalIdApplicationNo || '';
  const transactionType = formData.transactionType || '';
  const requestedFrom = formData.requestedFrom || '';
  const currentOwnerSellerName = formData.currentOwnerSellerName || '';
  const personMetAtSiteName = formData.personMetAtSiteName || '';
  const contactNoForPersonMet = formData.contactNoForPersonMet || '';
  const addressAsPerTRF = formData.addressAsPerTRF || '';
  const addressAsPerLegalDocuments = formData.addressAsPerLegalDocuments || '';
  const addressAsPerActualSite = formData.addressAsPerActualSite || '';
  const documentsProvided = formData.documentsProvided || '';
  const statusHolding = formData.statusHolding || '';
  const deliveryAgency = formData.deliveryAgency || '';
  const typeOfProperty = formData.typeOfProperty || '';
  const stateName = formData.stateName || '';
  const mainLocality = formData.mainLocality || '';
  const subLocality = formData.subLocality || '';
  const Streetonwhichpropertyislocated = formData.Streetonwhichpropertyislocated || '';
  const NearestLandmark = formData.NearestLandmark || '';
  const Pincode = formData.Pincode || '';
  const OccupationStatus = formData.OccupationStatus || '';
  const PropertyUsage = formData.PropertyUsage || '';
  const PropertyIdentifiable = formData.PropertyIdentifiable || '';
  const PropertyDemarcatedSeparatly = formData.PropertyDemarcatedSeparatly || '';
  const PropertyIdentifiedThrough = formData.PropertyIdentifiedThrough || '';
  const CityTownVillage = formData.CityTownVillage || '';
  const RoofConstruction = formData.RoofConstruction || '';
  const TypeOfStructure = formData.TypeOfStructure || '';
  const NoOfFloors = formData.NoOfFloors || '';
  const LocatedOnFloor = formData.LocatedOnFloor || '';
  const ExternalFinishing = formData.ExternalFinishing || '';
  const TypesOfFlooring = formData.TypesOfFlooring || '';
  const PresentAge = formData.PresentAge || '';
  const FuturePhysicalLife = formData.FuturePhysicalLife || '';
  const Latitude = formData.Latitude || '';
  const Longitude = formData.Longitude || '';
  const InfrastructureInArea = formData.InfrastructureInArea || '';
  const ClassOfLocality = formData.ClassOfLocality || '';
  const TypeOfRoad = formData.TypeOfRoad || '';
  const WidthOfRoad = formData.WidthOfRoad || '';
  const Propertyareaiscommunitydominatedare = formData.Propertyareaiscommunitydominatedare || '';

  const DistanceFromBusStop = formData.DistanceFromBusStop || '';
  const DistanceFromMainMarket = formData.DistanceFromMainMarket || '';
  const DistanceFromRailwayStation = formData.DistanceFromRailwayStation || '';
  const PropertyFallsUnderSeismicZone = formData.PropertyFallsUnderSeismicZone || '';
  const PropertyFallsUnderFloodZone = formData.PropertyFallsUnderFloodZone || '';
  const PropertyfallsunderfloodZone = formData.PropertyfallsunderfloodZone || '';
  const PropertyFallsUnderCycloneZone = formData.PropertyFallsUnderCycloneZone || '';
  const PropertyFallsInCRZone = formData.PropertyFallsInCRZone || '';
  const DegreeOfRiskAssociated = formData.DegreeOfRiskAssociated || '';
  const AnyRiskOfDemolition = formData.AnyRiskOfDemolition || '';
  const BoundariesMatching = formData.BoundariesMatching || '';
  const ReasonForNonMatching = formData.ReasonForNonMatching || '';
  const LegalAreaEast = formData.LegalAreaEast || '';
  const LegalAreaWest = formData.LegalAreaWest || '';
  const LegalAreaNorth = formData.LegalAreaNorth || '';
  const LegalAreaSouth = formData.LegalAreaSouth || '';
  const LegalTotalArea = formData.LegalTotalArea || '';
  const ActualAreaEast = formData.ActualAreaEast || '';
  const ActualAreaWest = formData.ActualAreaWest || '';
  const ActualAreaNorth = formData.ActualAreaNorth || '';
  const ActualAreaSouth = formData.ActualAreaSouth || '';
  const ActualTotalArea = formData.ActualTotalArea || '';
  const Floor = formData.Floor || '';
  const Accommodation = formData.Accommodation || '';
  const CarpetAreaSanctioned = formData.CarpetAreaSanctioned || '';
  const CarpetAreaSite = formData.CarpetAreaSite || '';
  const PermissibleArea = formData.PermissibleArea || '';
  const AdoptedArea = formData.AdoptedArea || '';
  const LayoutplanDetails = formData.LayoutplanDetails || '';
  const BuildingSanctionApprovedPlanDetails = formData.BuildingSanctionApprovedPlanDetails || '';
  const CommencementCertificate = formData.CommencementCertificate || '';
  const CompletionCertificate = formData.CompletionCertificate || '';
  const OtherDocuments = formData.OtherDocuments || '';
  const OwnershipDocuments = formData.OwnershipDocuments || '';
  const PropertyOwner = formData.PropertyOwner || '';
  const IfPlansNotAvailable = formData.IfPlansNotAvailable || '';
  const LandPlotArea = formData.LandPlotArea || '';
  const AdoptableBuiltUpArea = formData.AdoptableBuiltUpArea || '';
  const ConstructionCost = formData.ConstructionCost || '';
  const RecommendedRate = formData.RecommendedRate || '';
  const Totalvalue = formData.Totalvalue || '';
  const TotalConstructionValue = formData.TotalConstructionValue || '';
  const SpecialAmenities = formData.SpecialAmenities || '';
  const SpecialsAmenities = formData.SpecialsAmenities || '';
  const AdditionalCosts = formData.AdditionalCosts || '';
  const AdditionalsCost = formData.AdditionalsCost || '';
  const TotalLandValue = formData.TotalLandValue || '';
  const TotalFairMarketValue = formData.TotalFairMarketValue || '';
  const TotalFairMarketValues = formData.TotalFairMarketValues || '';
  const TotalFairMarketValuePresent = formData.TotalFairMarketValuePresent || '';
  const TotalRealizableValue = formData.TotalRealizableValue || '';
  const TotalForcedDistressedValue = formData.TotalForcedDistressedValue || '';
  const TotalForcedDistressedValuePresent = formData.TotalForcedDistressedValuePresent || '';
  const TotalForcedDistressedValuePresents = formData.TotalForcedDistressedValuePresents || '';
  const TotalForcedDistressedValuecomplete = formData.TotalForcedDistressedValuecomplete || '';


  const SBUA = formData.SBUA || '';
  const AdoptedRate = formData.AdoptedRate || '';
  const TotalValue = formData.TotalValue || '';

  const TotalForcedDistressedValuecompletes = formData.TotalForcedDistressedValuecompletes || '';
  const TotalRealizableValuePresents = formData.TotalRealizableValuePresents || '';
  const TotalRealizableValuePresent = formData.TotalRealizableValuePresent || '';

  const PercentageCompletion = formData.PercentageCompletion || '';
  const RecommendedConstructionValue = formData.RecommendedConstructionValue || '';
  const GovernmentGuidelineLand = formData.GovernmentGuidelineLand || '';
  const LandValue = formData.LandValue || '';
  const GovernmentGuidelineFlat = formData.GovernmentGuidelineFlat || '';
  const FlatValue = formData.FlatValue || '';
  const ForcedSaleValue = formData.ForcedSaleValue || '';
  const AverageRental = formData.AverageRental || '';
  const RealizableValue = formData.RealizableValue || '';
  const remark1 = formData.remark1 || '';
  const remark2 = formData.remark2 || '';
  const remark3 = formData.remark3 || '';
  const remark4 = formData.remark4 || '';
  const remark5 = formData.remark5 || '';

  // New separate fields (previously duplicated under wrong name)
  const coApplicantsName = formData.coApplicantsName || '';
  const valuationType = formData.valuationType || '';
  const copyOfDeedNo = formData.copyOfDeedNo || '';
  const perFloorUnits = formData.perFloorUnits || '';
  const projectCommencementDate = formData.projectCommencementDate || '';
  const expectedProjectCost = formData.expectedProjectCost || '';
  const QualityOfConstruction = formData.QualityOfConstruction || '';
  const MaintenanceOfProperty = formData.MaintenanceOfProperty || '';
  const ProgressFoundation = formData.ProgressFoundation || '';
  const ProgressFoundationPlan = formData.ProgressFoundationPlan || '';
  const ProgressPlinth = formData.ProgressPlinth || '';
  const ProgressDoorsWindows = formData.ProgressDoorsWindows || '';
  const ProgressRCCWork = formData.ProgressRCCWork || '';
  const ProgressElectrical = formData.ProgressElectrical || '';
  const ProgressBrickWorkInternal = formData.ProgressBrickWorkInternal || '';
  const ProgressPlumbing = formData.ProgressPlumbing || '';
  const ProgressBrickWorkExternal = formData.ProgressBrickWorkExternal || '';
  const ProgressSanitary = formData.ProgressSanitary || '';
  const ProgressPlasterInternal = formData.ProgressPlasterInternal || '';
  const ProgressPlasterExternal = formData.ProgressPlasterExternal || '';
  const ProgressPaintingInternal = formData.ProgressPaintingInternal || '';
  const ProgressPaintingExternal = formData.ProgressPaintingExternal || '';

  return (
    <div className={styles.container}>
      {/* Quick Access Navbar */}
      <nav className={quickStyles.quickAccessNav}>
        <h3 className={quickStyles.navTitle}>Quick Access Tools</h3>
        <div className={quickStyles.quickAccessButtons}>
          <a href="https://mail.google.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.gmail}`} title="Open Gmail">
            <span className={quickStyles.btnIcon}>✉</span>
            <span>Gmail</span>
          </a>
          <a href="https://web.whatsapp.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.whatsapp}`} title="Open WhatsApp">
            <span className={quickStyles.btnIcon}>💬</span>
            <span>WhatsApp</span>
          </a>
          <a href="https://www.google.com/maps" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maps}`} title="Open Google Maps">
            <span className={quickStyles.btnIcon}>📍</span>
            <span>Maps</span>
          </a>
          <a href="https://chat.openai.com" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.chatgpt}`} title="Open ChatGPT">
            <span className={quickStyles.btnIcon}>🤖</span>
            <span>ChatGPT</span>
          </a>
          <a href="https://eASR.igrmaharashtra.gov.in/" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.esar}`} title="Maharashtra eSAR Rates">
            <span className={quickStyles.btnIcon}>₹</span>
            <span>eSAR Rates</span>
          </a>
          <a href="https://maharera.maharashtra.gov.in" target="_blank" rel="noopener noreferrer" className={`${quickStyles.quickAccessBtn} ${quickStyles.maharera}`} title="MahaRERA Search Project">
            <span className={quickStyles.btnIcon}>🏗</span>
            <span>MahaRERA</span>
          </a>
          <button type="button" onClick={() => setShowCalculator(!showCalculator)} className={`${quickStyles.quickAccessBtn} ${quickStyles.calculator}`} title="Stage Calculator">
            <span className={quickStyles.btnIcon}>🧮</span>
            <span>Stage Calculator</span>
          </button>
        </div>
      </nav>

      {/* Stage Calculator Modal */}
      {showCalculator && (
        <div className={quickStyles.calculatorModal}>
          <div className={quickStyles.calculatorModalContent}>
            <button className={quickStyles.closeCalculator} onClick={() => setShowCalculator(false)} type="button">
              ✕
            </button>
            <StageCalculater />
          </div>
        </div>
      )}

      {/* Debug Info */}
      {Object.keys(formData).length === 0 && (
        <div className={styles.warningBox}>
          <h2 className={styles.warningTitle}>⚠️ No Form Data Received</h2>
          <p className={styles.warningText}>The form was submitted without any data. Please go back and fill out the form before submitting.</p>
          <p className={styles.warningTextSmall}>Debug: formData has {Object.keys(formData).length} fields</p>
        </div>
      )}

      <div className={styles.downloadSection}>
        <button
          onClick={handleSaveReport}
          disabled={isSaving}
          className={styles.saveBtn}
        >
          {isSaving ? 'Saving...' : savedReportId ? 'Update Report' : 'Save Final Report Draft'}
        </button>
        <button
          onClick={handleDownloadPdf}
          disabled={isDownloadingPdf}
          className={styles.downloadBtn}
        >
          {isDownloadingPdf ? 'Generating PDF...' : 'Download PDF'}
        </button>
      </div>
      <div
        ref={reportRef}
        data-pdf-root="landtfinance"
        className={styles.reportWrapper}
        style={formData.firmBackgroundLogo ? {
          backgroundImage: `url(${formData.firmBackgroundLogo})`,
          backgroundPosition: 'center center',
          backgroundRepeat: 'no-repeat',
          backgroundSize: '50%',
          backgroundAttachment: 'fixed'
        } : undefined}
      >
        {formData.firmBackgroundLogo && (
          <div
            className={styles.bgOverlay}
            style={{ backgroundImage: `url(${formData.firmBackgroundLogo})` }}
          />
        )}

        <table className={styles.reportTable} style={{ marginBottom: '10px' }}>
          <caption>
            <div className={styles.captionOuter}>
              <div className={styles.captionInner}>
                <div className={styles.captionTopBar} />
                <div className={styles.captionContent}>
                  <div className={styles.captionCenter}>
                    <div className={styles.captionTitle}>SHRIKRISHNA</div>
                    <div className={styles.captionSubtitle}>CONSULTANCY</div>
                    <div className={styles.captionDivider} />
                    <div className={styles.captionDetails}>
                      <div className={styles.captionDetailsBold}>ENGG. PANKAJ SUDAM BAGUL B.E. CIVIL</div>
                      <div>REG.NO. NSK/CCT/34AB/PSB/337/42/CT-|/2020-2021</div>
                      <div>Email: SHRIKRISHNACONSULTANCY210@GMAIL.COM</div>
                      <div>MB.NO. 9730566537 / 7276113770</div>
                    </div>
                  </div>
                </div>
                <div className={styles.captionBottomBar} />
              </div>
            </div>
          </caption>
          <tr>
            <th colSpan="18"><name>VALUATION REPORT:</name></th>
          </tr>
          <tr>
            <th colSpan={4}><label for='proposalIdApplicationNo'>REF NO :</label></th>
            <th colSpan="5"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange}></input></th>

            <th colSpan={4}><label for='dateOfReportRelease'>Date of Report release :</label></th>
            <th colSpan="5"><input type='text' name='dateOfReportRelease' id='dateOfReportRelease' value={dateOfReportRelease} onChange={handleChange}></input></th>

          </tr>
          <tr><th colSpan={4}> <label for="nameOfvaluationAgency">Valuer Name :</label></th>
            <th colSpan="14"><input list="Name of valuation Agency" name='nameOfvaluationAgency' id='nameOfvaluationAgency' value={nameOfvaluationAgency} onChange={handleChange} />
              <datalist id="Name of valuation Agency">
                <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL">VASTUVISHWA , PANKAJ SUDAM BAGUL</option>
                <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL">VASTUVISHWA , PANKAJ SUDAM BAGUL</option>
              </datalist> </th>
          </tr>

          <tr className={styles.colwidth} ><th><name>No</name></th>
            <th colSpan={5}><name>Points</name></th>
            <th colSpan={12}><name>Remarks</name></th>
          </tr>
          <tr>
            <th rowSpan={2}><label for='1'>1 </label></th>
            <th colSpan={5}><label for='branchNameId'>Name of the Finance :</label></th>
            <th colSpan="12"><input type='text' name='branchNameId' id='branchNameId' value={formData.branchNameId ?? ''} onChange={handleChange}></input></th>

          </tr>
          <tr>
            <th colSpan={5}><label for='proposalIdApplicationNo'>Application No. :</label></th>
            <th colSpan="12"><input type='text' name='proposalIdApplicationNo' id='proposalIdApplicationNo' value={proposalIdApplicationNo} onChange={handleChange}></input></th>
          </tr>


          <tr>
            <th rowSpan={1}><label for='2'>2 </label></th>
            <th colSpan={5}><label for='applicantsName'>Customer’s name [loan applicant] :</label></th>
            <th colSpan="12"><input type='text' name='applicantsName' id='applicantsName' value={applicantsName} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='3'>3 </label></th>
            <th colSpan={5}><label htmlFor='coApplicantsName'>Co - applicant Name:</label></th>
            <th colSpan="12"><input type='text' name='coApplicantsName' id='coApplicantsName' value={coApplicantsName} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th ><label for='4'>4 </label></th>
            <th colSpan={5}><label for='currentOwnerSellerName'>Name of Current Owner/Seller :</label></th>
            <th colSpan="12"><input type='text' name='currentOwnerSellerName' id='currentOwnerSellerName' value={currentOwnerSellerName} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th ><label for='5'>5 </label></th>
            <th colSpan={5}><label for='addressAsPerActualSite'>Complete property address :</label></th>
            <th colSpan="12"><input type='text' name='addressAsPerActualSite' id='addressAsPerActualSite' value={addressAsPerActualSite} onChange={handleChange}></input></th>

          </tr>
          <tr>
            <th ><label for='6'>6 </label></th>
            <th colSpan={5}><label for='Pincode'>Pincode :</label></th>
            <th colSpan="12"><input type='number' name='Pincode' id='Pincode' value={Pincode} onChange={handleChange}></input></th>

          </tr>
          <tr>
            <th rowSpan={1}><label for='7'>7 </label></th>
            <th colSpan={5}> <label for='addressAsPerLegalDocuments'>Legal address :</label></th>
            <th colSpan="12"> <input type='text' name='addressAsPerLegalDocuments' id='addressAsPerLegalDocuments' value={addressAsPerLegalDocuments} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='8'>8 </label></th>
            <th colSpan={5}><label for='NearestLandmark'>Nearest Landmark :</label></th>
            <th colSpan="12"><input type='text' name='NearestLandmark' id='NearestLandmark' value={NearestLandmark} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th rowSpan={2}><label for='9'>9</label></th>
            <th colSpan={5}><label htmlFor='DistanceFromBusStop'>Distance from Bus Stop(KM) :</label></th>
            <th colSpan="12"><input type='text' name='DistanceFromBusStop' id='DistanceFromBusStop' value={DistanceFromBusStop} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>

            <th colSpan={5}><label for='name'>Distance from Railway Station(KM) :</label></th>
            <th colSpan="12"> <input type='text' name='DistanceFromRailwayStation' id='DistanceFromRailwayStation' value={DistanceFromRailwayStation} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='10'>10</label></th>
            <th colSpan={5}><label for="ClassofLocality">Class of Locality :</label></th>
            <th colSpan="12"><input list="Class of Locality" name='ClassOfLocality' id='ClassOfLocality' value={ClassOfLocality} onChange={handleChange} />
              <datalist id="Class of Locality">
                <option value="High-end Class"></option>
                <option value="Upper-Mid-end Class"></option>
                <option value="Mid-end Class"></option>
                <option value="Lower Class"></option>
              </datalist><br></br></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='11'>11</label></th>

            <th colSpan={5}><label htmlFor="valuationType">Valuation: Whether fresh / revaluation / periodic valuation</label></th>
            <th colSpan="12"><input list="valuationTypeList" name='valuationType' id='valuationType' value={valuationType} onChange={handleChange} />
              <datalist id="valuationTypeList">
                <option value="fresh "></option>
                <option value="revaluation"></option>
                <option value="periodic valuation"></option>

              </datalist><br></br></th>
          </tr>


          <tr>
            <th rowSpan={1}><label for='12'>12</label></th>
            <th colSpan={5}><label for='dateOfSiteVisit'>Date :</label></th>
            <th colSpan="12"><input type='text' name='dateOfSiteVisit' id='dateOfSiteVisit' value={dateOfSiteVisit} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='13'>13</label></th>
            <th colSpan={5}><label for="Infrastructureinthearea">Infrastructure in the area :</label></th>
            <th colSpan="12"><input list="Infrastructure in the area" name='InfrastructureInArea' id='InfrastructureInthearea' value={InfrastructureInArea} onChange={handleChange} />
              <datalist id="Infrastructure in the area">
                <option value="Average"></option>
                <option value="Fair"></option>
                <option value="Good"></option>
                <option value="Very Good"></option>
                <option value="Under Developed"></option>
              </datalist></th>
          </tr>


          <th rowSpan={6}><label for='14'>14</label></th>
          <tr className={styles.colwidth} ><th colSpan={3}><name>Boundaries of the property GPH NO. 114</name></th>
            <th colSpan={7}><name>As per site visit</name></th>
            <th colSpan={7}><name>As per Four Boundary Certificate</name></th></tr>
          <tr>
            <th colSpan={3}><name>North</name></th>
            <td colSpan={7}><input for='North' type="text" placeholder='' id='North' className={styles.input} /></td>
            <td colSpan={7}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>South</name></th>
            <td colSpan={7} ><input for='South' type="text" placeholder='' id='South' className={styles.input} /></td>
            <td colSpan={7} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>East</name></th>
            <td colSpan={7}><input for='East' type="text" placeholder='' id='East' className={styles.input} /></td>
            <td colSpan={7}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan={3}><name>West</name></th>
            <td colSpan={7} ><input for='Wes' type="text" placeholder='' id='West' className={styles.input} /></td>
            <td colSpan={7} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
        </table>

        <table>
          <tr>
            <th rowSpan={1}><label for='15'>15</label></th>
            <td colSpan={4}> <label htmlFor='BoundariesMatching'>Does the boundaries at site match, as mentioned in documentation? :</label></td>
            <th colSpan="13"><input list='Boundaries Matching' type='text' name='BoundariesMatching' id='BoundariesMatching' value={BoundariesMatching} onChange={handleChange} />
              <datalist id="Boundaries Matching">
                <option value="Yes"></option>
                <option value="No"></option>
              </datalist></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='16'>16</label></th>
            <th colSpan={4} ><label for="Status Holding">Status of the land/flat:
              freehold / leased / development authority :</label></th>
            <th colSpan="13"><input list="Status Holding" name='statusHolding' id='statusHolding' value={statusHolding} onChange={handleChange} />
              <datalist id="Status Holding">
                <option value="Free Hold"></option>
                <option value="Lease Holding"></option>
                <option value="development authority"></option>
              </datalist></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='17'>17</label></th>
            <th colSpan={4}><label for='TypeofProperty'>Type of Property :                                                         </label></th>
            <th colSpan="13"><input list="TypeofProperty" name='typeOfProperty' id='typeOfProperty' value={typeOfProperty} onChange={handleChange} />
              <datalist id='TypeofProperty'>
                <option value="Flat"></option>
                <option value="Bungalow"></option>
                <option value="Row House"></option>
                <option value="Duplex"></option>
                <option value="Shop"></option>
                <option value="Godown"></option>
                <option value="Office"></option>
                <option value="Industrial"></option>
                <option value="Plot"></option>
                <option value="Under-Construction"></option>
              </datalist></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='18'>18</label></th>
            <th colSpan={4}><label htmlFor="PropertyUsage">Approved usages of property: :</label></th>
            <th colSpan="13">
              <input list="PropertyUsageList" name='PropertyUsage' id='PropertyUsage' value={PropertyUsage} onChange={handleChange} />
              <datalist id="PropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Agricultural ">Agricultural </option>
                <option value="Industrial">Industrial</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
                <option value=" mixed"> mixed</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='19'>19</label></th>
            <th colSpan={4}><label htmlFor="ActualPropertyUsage">Actual usage of the property :</label></th>
            <th colSpan="13">
              <input list="ActualPropertyUsageList" name='ActualPropertyUsage' id='ActualPropertyUsage' value={formData.ActualPropertyUsage ?? ''} onChange={handleChange} />
              <datalist id="ActualPropertyUsageList">
                <option value="Residential">Residential</option>
                <option value="Agricultural ">Agricultural </option>
                <option value="Industrial">Industrial</option>
                <option value="Plot">Plot</option>
                <option value="Commercial">Commercial</option>
                <option value=" mixed"> mixed</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='20'>20</label></th>
            <th colSpan={4}><label for="Type of Structure">Type of Structure :</label></th>
            <th colSpan="13"><input list="Type of Structure" name='TypeOfStructure' id='TypeOfStructure' value={TypeOfStructure} onChange={handleChange} />
              <datalist id="Type of Structure">
                <option value="RCC"></option>
                <option value="Load Bearing"></option>
                <option value=" Aluform Shuttering"></option>
              </datalist><br></br></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='21'>21</label></th>
            <th colSpan={4}><label for='OccupationStatus'>Occupation Status :</label></th>
            <th colSpan="13"><input list="Occupation Status" name='OccupationStatus' id='OccupationStatus' value={OccupationStatus} onChange={handleChange} />
              <datalist id='Occupation Status'>
                <option value='Seller'></option>
                <option value=' Self ‐Occupiedly'></option>
                <option value='Rented '></option>
                <option value='Vacant '></option>
                <option value='Under-Construction'></option>
              </datalist></th>
          </tr>
          <tr>
            <th rowSpan={3}><label for='22'>22</label></th>
            <th colSpan={4}><label for='requestFrom'>Unit details: (no. of rooms, hall, pantry & toilet) :</label></th>
            <th colSpan="13"><input type='text' name='requestFrom' id='requestFrom' value={requestFrom} onChange={handleChange}></input></th>
          </tr>


          <tr>
            <th colSpan={17}><name>Approval details:</name></th>
          </tr>
          <tr>
            <td colSpan={4}> <label htmlFor='LayoutplanDetails'>Layout approval No. :</label></td>
            <td colSpan="13"><input type='text' name='LayoutplanDetails' id='LayoutplanDetails' value={LayoutplanDetails} onChange={handleChange}></input><br></br></td>
          </tr>

          <tr>
            <th rowSpan={7}><label for='23'>23</label></th>
            <th colSpan={4}><label htmlFor='BuildingSanctionApprovedPlanDetails'>Copy of sanctioned planprovided. Plan No: :</label></th>
            <th colSpan="13"><input type='text' name='BuildingSanctionApprovedPlanDetails' id='BuildingSanctionApprovedPlanDetails' value={BuildingSanctionApprovedPlanDetails} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4}><label for='transactionType'>Jurisdiction/ Local Municipal body:</label></th>

            <th colSpan="13"><input type='text' name='transactionType' id='transactionType' value={transactionType} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th colSpan={4}><label for="mainLocality">LOCATION TYPE :</label></th>
            <th colSpan="13"><input list="Locality" name='mainLocality' id='mainLocality' value={mainLocality} onChange={handleChange} />
              <datalist id="Locality">
                <option value="URBAN"></option>
                <option value="RURAL"></option>

              </datalist></th>
          </tr>

          <tr>
            <th colSpan={4}> <label htmlFor='copyOfDeedNo'>Copy of deed provided. Deed No :</label></th>
            <th colSpan="13"><input type='text' name='copyOfDeedNo' id='copyOfDeedNo' value={copyOfDeedNo} onChange={handleChange}></input></th>
          </tr>

          <tr>

            <th colSpan={4}> <label htmlFor='CommencementCertificate'>Copy of Commencement Certificate :</label></th>
            <th colSpan="13"><input type='text' name='CommencementCertificate' id='CommencementCertificate' value={CommencementCertificate} onChange={handleChange}></input></th>

          </tr>

          <tr>
            <th colSpan={4}><label htmlFor='CompletionCertificate'>Occupancy Certificate / Completion Certificate:</label></th>
            <th colSpan="13"><input type='text' name='CompletionCertificate' id='CompletionCertificate' value={CompletionCertificate} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr >
            <th colSpan={4}><label for='documentsProvided'>List of document verificationents for:</label></th>
            <th colSpan="13"><input type='text' name='documentsProvided' id='documentsProvided' value={documentsProvided} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='24'>24</label></th>
            <th colSpan={4}><label for='Constructiondetails:'>Construction details: :</label></th>
            <th colSpan="13"><input type='text' name='deliveryAgency' id='deliveryAgency' value={deliveryAgency} onChange={handleChange}></input><br></br></th> </tr>


          <tr>
            <th rowSpan={1}><label for='25'>25</label></th>
            <th colSpan={4}><label htmlFor='perFloorUnits'>Per Floor Units: :</label></th>
            <th colSpan="13"><input type='text' name='perFloorUnits' id='perFloorUnits' value={perFloorUnits} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th rowSpan={2}><label for='26'>26</label></th>
            <th rowSpan={2} colSpan={4}><label for='Ageoftheproperty:'>Age of the property:</label></th>
            <th colSpan={4}><label htmlFor='PresentAge'>Present life:</label></th>
            <th colSpan="9"><input type='number' name='PresentAge' id='PresentAge' value={PresentAge} onChange={handleChange}></input></th>
          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='FuturePhysicalLife'>Residual Life :</label></th>
            <th colSpan="9"><input type='number' name='FuturePhysicalLife' id='FuturePhysicalLife' value={FuturePhysicalLife} onChange={handleChange}></input><br></br></th>
          </tr>
        </table>

        <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th rowSpan={6}><label for='27'>27</label></th>

            <th rowSpan={2} colSpan={2}><label for='Land Area  '>Land Area  </label></th>
            <th colSpan={5}><label for='As per Agreement '>As per Agreement </label></th>
            <th colSpan={5}><label for='As per Measurement '>As per Measurement </label></th>
            <th colSpan={5}><label for='As perApproved plan  '>As per Approved plan  </label></th>
          </tr>
          <tr>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th rowSpan={1} colSpan={2}><label for='Total Area'>Total Area  </label></th>

            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={4}><label htmlFor='RateRangeofinthelocality(RSpersq.ft.)'>LAND RATE RANGE  :</label></th>
            <th colSpan="13"><input type='text' name='RateRangeofinthelocality(RSpersq.ft.)' id='RateRangeofinthelocality(RSpersq.ft.)' value={formData['RateRangeofinthelocality(RSpersq.ft.)'] ?? formData.RateRangeofinthelocality ?? ''} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th colSpan={3}><label for='Floor level build up area  '>Floor level build up area </label></th>
            <th colSpan={5}><label for='As per Agreement '>As per Agreement </label></th>
            <th colSpan={5}><label for='As per Measurement '>As per Measurement </label></th>
            <th colSpan={4}><label for='As perApproved plan  '>As per Approved plan  </label></th>
          </tr>
          <tr>
            <th rowSpan={1} colSpan={3}><label for='Floor level build up area  '>Ground Floor build up area </label></th>
            <td colSpan={5} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th rowSpan={5}><label for='28'>28</label></th>

            <th colSpan={3}><label for='Floor level build up area  '>First Floor build up area </label></th>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label for='Floor level build up area  '> Second Floor build up area </label></th>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th colSpan={3}><label for='Floor level build up area  '> Third Floor build up area </label></th>
            <td colSpan={5} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>


          <tr>
            <th rowSpan={1} colSpan={3}><label for='Floor level build up area  '>TOTAL Built‐Up Area / S. Built-Up Area </label></th>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4}> <input type="text" placeholder='' className={styles.input} /></td>
          </tr>

          <tr>
            <th rowSpan={1} colSpan={3}><label for='Floor level build up area  '>Carpet up area </label></th>
            <td colSpan={5}> <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={5} > <input type="text" placeholder='' className={styles.input} /></td>
            <td colSpan={4} > <input type="text" placeholder='' className={styles.input} /></td>
          </tr>
          <tr>
            <th colSpan="18"><name>VALUVATION:</name></th>
          </tr>

          <tr>
            <th rowSpan={7}><label for='29'>29</label></th>
            <th rowSpan={7} colSpan={4}><label for='Fair Market Valuation after completion of Property.  '>Fair Market Valuation after completion of Property.  </label></th>
            <th rowSpan={1} colSpan={3}><label for='Particulars '>Particulars </label></th>
            <th rowSpan={1} colSpan={3}><label for='Area  '>Area </label></th>
            <th rowSpan={1} colSpan={3}><label for='Rate'>Rate</label></th>
            <th rowSpan={1} colSpan={4}><label for='Amount '>Amount </label></th>
          </tr>

          <tr>
            <th colSpan={3}><label>Land Area</label></th>
            <td colSpan={3}><input type="text" name='LT_Land_Area' placeholder='Area' className={styles.input} value={formData.LT_Land_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LT_Land_Rate' placeholder='Rate' className={styles.input} value={formData.LT_Land_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='LT_Land_Amt' placeholder='Auto' className={styles.input} value={formData.LT_Land_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label>Built up area GF</label></th>
            <td colSpan={3}><input type="text" name='LT_GF_Area' placeholder='Area' className={styles.input} value={formData.LT_GF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LT_GF_Rate' placeholder='Rate' className={styles.input} value={formData.LT_GF_Rate ?? ''} onChange={handleChange} /></td>

            <td colSpan={4}><input type="text" name='LT_GF_Amt' placeholder='Auto' className={styles.input} value={formData.LT_GF_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>


          <tr>
            <th colSpan={3}><label>Built up area FF</label></th>
            <td colSpan={3}><input type="text" name='LT_FF_Area' placeholder='Area' className={styles.input} value={formData.LT_FF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LT_FF_Rate' placeholder='Rate' className={styles.input} value={formData.LT_FF_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='LT_FF_Amt' placeholder='Auto' className={styles.input} value={formData.LT_FF_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label>Built up area SF</label></th>
            <td colSpan={3}><input type="text" name='LT_SF_Area' placeholder='Area' className={styles.input} value={formData.LT_SF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LT_SF_Rate' placeholder='Rate' className={styles.input} value={formData.LT_SF_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='LT_SF_Amt' placeholder='Auto' className={styles.input} value={formData.LT_SF_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label>Built up area TF</label></th>
            <td colSpan={3}><input type="text" name='LT_TF_Area' placeholder='Area' className={styles.input} value={formData.LT_TF_Area ?? ''} onChange={handleChange} /></td>
            <td colSpan={3}><input type="text" name='LT_TF_Rate' placeholder='Rate' className={styles.input} value={formData.LT_TF_Rate ?? ''} onChange={handleChange} /></td>
            <td colSpan={4}><input type="text" name='LT_TF_Amt' placeholder='Auto' className={styles.input} value={formData.LT_TF_Amt ?? ''} readOnly style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }} /></td>
          </tr>
          <tr>
            <th colSpan={3}><label>Total</label></th>
            <td colSpan={3}></td>
            <td colSpan={3}></td>
            <td colSpan={4}><input type="text" name='LT_Total_Amt' placeholder='Auto' className={styles.input} value={formData.LT_Total_Amt ?? ''} readOnly style={{ backgroundColor: '#fffbe6', fontWeight: 'bold', color: '#b45309' }} /></td>
          </tr>
          <tr>
            <th rowSpan={1}><label for='30'>30</label></th>

            <th colSpan={4}><label for='name'>Progress of work :</label></th>
            <th colSpan="13"> <input type='text' name='PercentageCompletion' id='PercentageCompletion' value={PercentageCompletion} onChange={handleChange}></input></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='31'>31</label></th>
            <th colSpan={4}><label for='name'>Recommendation - </label></th>
            <th colSpan="13"><input type='text' name='RecommendedConstructionValue' id='RecommendedConstructionValue' value={RecommendedConstructionValue} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='32'>32</label></th>
            <th colSpan={4}><label for='name'>Present Market Value  :</label></th>
            <th colSpan="13"> <input type='text' name='TotalForcedDistressedValuePresent' id='TotalForcedDistressedValuePresent' value={TotalForcedDistressedValuePresent} onChange={handleChange}></input><br></br></th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='33'>33</label></th>
            <th colSpan={4}><label for='TotalFairMarketValues'>Fair Market Value (FMV) of the property based on completion (100%):</label></th>
            <th colSpan="13"><input type='text' name='TotalFairMarketValues' id='TotalFairMarketValues' value={TotalFairMarketValues} onChange={handleChange}></input></th>
          </tr>


          <tr>
            <th rowSpan={1}><label for='34'>34</label></th>
            <th colSpan={4}><label for='name'>Distress sale value (80% Of FMV):</label></th>
            <th colSpan="13"><input type='text' name='LT_Distress80' id='LT_Distress80' value={formData.LT_Distress80 ?? ''} readOnly style={{ backgroundColor: '#f0f4ff', fontWeight: 'bold', color: '#1d4ed8' }} /></th>

          </tr>

          <tr>
            <th rowSpan={1}><label for='35'>35</label></th>
            <th colSpan={4}><label for='name'>Realizable value (90% Of FMV):</label></th>
            <th colSpan="13"><input type='text' name='LT_Realizable90' id='LT_Realizable90' value={formData.LT_Realizable90 ?? ''} readOnly style={{ backgroundColor: '#f0f4ff', fontWeight: 'bold', color: '#1d4ed8' }} /></th>

          </tr>

        </table>

        <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <th rowSpan={1}><label for='36'>36</label></th>
            <th colSpan={4}><label htmlFor='projectCommencementDate'>Date of project commencement & date of expected project completion </label></th>
            <th colSpan="13"><input type='text' name='projectCommencementDate' id='projectCommencementDate' value={projectCommencementDate} onChange={handleChange}></input><br></br></th>


          </tr>
          <tr>
            <th rowSpan={1}><label for='37'>37</label></th>
            <th colSpan={4}><label htmlFor='expectedProjectCost'>Expected cost of the project (41 + 44a)</label></th>
            <th colSpan="13"><input type='text' name='expectedProjectCost' id='expectedProjectCost' value={expectedProjectCost} onChange={handleChange}></input><br></br></th>

          </tr>
          <tr>
            <th rowSpan={1}><label for='38'>38</label></th>
            <th colSpan={4}><label htmlFor="ExternalFinishing">Remarks on construction: (Good / Average / Bad) :</label></th>
            <th colSpan="13">
              <input list="ExternalFinishingList" name='ExternalFinishing' id='ExternalFinishing' value={ExternalFinishing} onChange={handleChange} />
              <datalist id="ExternalFinishingList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='39'>39</label></th>
            <th colSpan={4}><label htmlFor='PropertyIdentifiable'>Compliances with sanction plan: (Yes / No) :</label></th>
            <th colSpan="13">
              <input list="PropertyIdentifiableList" name='PropertyIdentifiable' id='PropertyIdentifiable' value={PropertyIdentifiable} onChange={handleChange} />
              <datalist id="PropertyIdentifiableList">
                <option value='Yes'>Yes</option>
                <option value='No'>No</option>
              </datalist>
            </th>

          </tr>
          <tr>
            <th rowSpan={1}><label for='40'>40</label></th>
            <th colSpan={4}><label htmlFor="QualityOfConstruction">Quality	of	construction:	(Good/ AVERAGE / Bad) :</label></th>
            <th colSpan="13">
              <input list="QualityOfConstructionList" name='QualityOfConstruction' id='QualityOfConstruction' value={QualityOfConstruction} onChange={handleChange} />
              <datalist id="QualityOfConstructionList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='41'>41</label></th>
            <th colSpan={4}><label htmlFor='ConstructionAsPerPlan'>Construction has been made as per Plan:</label></th>
            <th colSpan="13">
              <input list="ConstructionAsPerPlanList" name='ConstructionAsPerPlan' id='ConstructionAsPerPlan' value={formData.ConstructionAsPerPlan ?? ''} onChange={handleChange} />
              <datalist id="ConstructionAsPerPlanList">
                <option value='Yes'>Yes</option>
                <option value='No'>No</option>
                <option value='Not Provided'>Not Provided</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='42'>42</label></th>
            <th colSpan={4}><label htmlFor="MaintenanceOfProperty">Maintenance of the property :</label></th>
            <th colSpan="13">
              <input list="MaintenanceOfPropertyList" name='MaintenanceOfProperty' id='MaintenanceOfProperty' value={MaintenanceOfProperty} onChange={handleChange} />
              <datalist id="MaintenanceOfPropertyList">
                <option value="Average">Average</option>
                <option value="Fair">Fair</option>
                <option value="Good">Good</option>
                <option value="Very Good">Very Good</option>
                <option value="Under-Construction">Under-Construction</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th rowSpan={10}><label for='43'>43</label></th>
            <th rowSpan={1} colSpan={17}><label for='Progress of work  '>Progress of work  </label></th>
          </tr>

          <tr>
            <th colSpan={3}><label htmlFor='ProgressFoundation'>Foundation:</label></th>
            <th colSpan="5">
              <input list="ProgressList_Foundation" name='ProgressFoundation' id='ProgressFoundation' value={ProgressFoundation} onChange={handleChange} />
              <datalist id="ProgressList_Foundation">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
            <th colSpan={4}><label htmlFor='ProgressFoundationPlan'>Construction has been made as per Plan:</label></th>
            <th colSpan="5">
              <input list="ProgressList_FoundationPlan" name='ProgressFoundationPlan' id='ProgressFoundationPlan' value={ProgressFoundationPlan} onChange={handleChange} />
              <datalist id="ProgressList_FoundationPlan">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='ProgressPlinth'>Plinth:</label></th>
            <th colSpan="5">
              <input list="ProgressList_Plinth" name='ProgressPlinth' id='ProgressPlinth' value={ProgressPlinth} onChange={handleChange} />
              <datalist id="ProgressList_Plinth">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
            <th colSpan={4}><label htmlFor='ProgressDoorsWindows'>Doors & windows:</label></th>
            <th colSpan="5">
              <input list="ProgressList_DoorsWindows" name='ProgressDoorsWindows' id='ProgressDoorsWindows' value={ProgressDoorsWindows} onChange={handleChange} />
              <datalist id="ProgressList_DoorsWindows">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='ProgressRCCWork'>RCC work:</label></th>
            <th colSpan="5">
              <input list="ProgressList_RCCWork" name='ProgressRCCWork' id='ProgressRCCWork' value={ProgressRCCWork} onChange={handleChange} />
              <datalist id="ProgressList_RCCWork">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
            <th colSpan={4}><label htmlFor='ProgressElectrical'>Electrical:</label></th>
            <th colSpan="5">
              <input list="ProgressList_Electrical" name='ProgressElectrical' id='ProgressElectrical' value={ProgressElectrical} onChange={handleChange} />
              <datalist id="ProgressList_Electrical">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th rowSpan={2} colSpan={3}><label for='Brick Work  '>Brick Work </label></th>
            <th colSpan={3}><label htmlFor='ProgressBrickWorkInternal'>Internal:</label></th>
            <th colSpan="4">
              <input list="ProgressList_BrickInternal" name='ProgressBrickWorkInternal' id='ProgressBrickWorkInternal' value={ProgressBrickWorkInternal} onChange={handleChange} />
              <datalist id="ProgressList_BrickInternal">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
            <th colSpan={3}><label htmlFor='ProgressPlumbing'>Plumbing:</label></th>
            <th colSpan="4">
              <input list="ProgressList_Plumbing" name='ProgressPlumbing' id='ProgressPlumbing' value={ProgressPlumbing} onChange={handleChange} />
              <datalist id="ProgressList_Plumbing">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th colSpan={3}><label htmlFor='ProgressBrickWorkExternal'>External:</label></th>
            <th colSpan="4">
              <input list="ProgressList_BrickExternal" name='ProgressBrickWorkExternal' id='ProgressBrickWorkExternal' value={ProgressBrickWorkExternal} onChange={handleChange} />
              <datalist id="ProgressList_BrickExternal">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th >
            <th colSpan={3}><label htmlFor='ProgressSanitary'>Sanitary:</label></th>
            <th colSpan="4">
              <input list="ProgressList_Sanitary" name='ProgressSanitary' id='ProgressSanitary' value={ProgressSanitary} onChange={handleChange} />
              <datalist id="ProgressList_Sanitary">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th rowSpan={2} colSpan={4}><label for='Plaster Work'>Plaster Work </label></th>
            <th colSpan={4}><label htmlFor='ProgressPlasterInternal'>Internal:</label></th>
            <th colSpan="9">
              <input list="ProgressList_PlasterInternal" name='ProgressPlasterInternal' id='ProgressPlasterInternal' value={ProgressPlasterInternal} onChange={handleChange} />
              <datalist id="ProgressList_PlasterInternal">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>

          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='ProgressPlasterExternal'>External:</label></th>
            <th colSpan="9">
              <input list="ProgressList_PlasterExternal" name='ProgressPlasterExternal' id='ProgressPlasterExternal' value={ProgressPlasterExternal} onChange={handleChange} />
              <datalist id="ProgressList_PlasterExternal">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
          </tr>
          <tr>
            <th rowSpan={2} colSpan={4}><label for='Painting'>Painting </label></th>
            <th colSpan={4}><label htmlFor='ProgressPaintingInternal'>Internal:</label></th>
            <th colSpan="9">
              <input list="ProgressList_PaintingInternal" name='ProgressPaintingInternal' id='ProgressPaintingInternal' value={ProgressPaintingInternal} onChange={handleChange} />
              <datalist id="ProgressList_PaintingInternal">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>

          </tr>
          <tr>
            <th colSpan={4}><label htmlFor='ProgressPaintingExternal'>External:</label></th>
            <th colSpan="9">
              <input list="ProgressList_PaintingExternal" name='ProgressPaintingExternal' id='ProgressPaintingExternal' value={ProgressPaintingExternal} onChange={handleChange} />
              <datalist id="ProgressList_PaintingExternal">
                <option value='Completed'>Completed</option>
                <option value='InCompleted'>In-Completed</option>
              </datalist>
            </th>
          </tr>

          <tr>
            <th rowSpan={1}><label for='44'>44</label></th>
            <th colSpan={4}><label for='personMetAtSiteName'>SURROUNDING DEVELPOMENT / HABITATION :</label></th>
            <th colSpan="13"><input type='text' name='personMetAtSiteName' id='personMetAtSiteName' value={personMetAtSiteName} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr><th rowSpan={1}><label for='45'>45</label></th>
            <th colSpan={4}><label for='name'>Latitude :</label></th>
            <th colSpan="4"><input type='text' name='Latitude' id='Latitude' value={Latitude} onChange={handleChange}></input></th>

            <th colSpan={4}><label for='name'>Longitude :</label></th>
            <th colSpan="5"><input type='text' name='Longitude' id='Longitude' value={Longitude} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='46'>46</label></th>
            <th colSpan={4}><label for='requestedFrom'>Name of Site Engineer :</label></th>
            <th colSpan="13"><input type='text' name='requestedFrom' id='requestedFrom' value={requestedFrom} onChange={handleChange}></input><br></br></th>
          </tr>
          <tr>
            <th rowSpan={1}><label for='47'>47</label></th>
            <th rowSpan={1} colSpan={3}><label for='Whether the land & building is having free access'>Whether the land & building is having free access</label></th>
            <th colSpan={3}><label for="TypeofRoad">Type of Road :</label></th>
            <th colSpan="4"><input list="Type of Road" name='TypeOfRoad' id='TypeOfRoad' value={TypeOfRoad} onChange={handleChange} />
              <datalist id="Type of Road">
                <option value="Concrete"></option>
                <option value="Tar"></option>
                <option value="WBM"></option>
                <option value="Pandhan Road"></option>
              </datalist></th>

            <th colSpan={3}><label for="Width of Road(Fit)">Width of Road : (Fit)</label></th>
            <th colSpan="4"><input list="Width of Road(Fit)" name='WidthOfRoad' id='WidthOfRoad' value={WidthOfRoad} onChange={handleChange} />
              <datalist id="Width of Road(Fit)">
                <option value="5 feet"></option>
                <option value="10 Feet"></option>
                <option value="15 fett"></option>
                <option value="20 feet"></option>
              </datalist><br></br></th>
          </tr>

        </table>

        <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <td colSpan={18}>
              <p>
                ANNEXURE‐A <br></br>


                DETAILS OF VALUATION AND VALUATION COMPUTATION INTRODUCTION:‐ <br></br>

                Pursuant to the instructions received from the Manager <td > <input type="text" placeholder='' className={styles.input} /></td>to ascertain ‘MARKETVALUE’(MV) of the above property, in favor of and its neighborhood area had been inspected on <td > <input type="text" placeholder='' className={styles.input} /></td> and the property had been identified by us with the help of Contact person <td > <input type="text" placeholder='' className={styles.input} /></td>
              </p>
            </td>
          </tr>

          <tr>
            <th colSpan="18"><name>Remarks/Observation :</name></th></tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark1">Remark 1 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark1"
                name="remark1"
                list="Remark1List"
                value={remark1}
                onChange={handleChange}
              />
              <datalist id="Remark1List">
                <option value="Subjected property 2BHK Residential flat in floor No 2" />

              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark2">Remark 2 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark2"
                name="remark2"
                list="Remark2List"
                value={remark2}
                onChange={handleChange}
              />
              <datalist id="Remark2List">

                <option value="Address - " />

              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark3">Remark 3 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark3"
                name="remark3"
                list="Remark3List"
                value={remark3}
                onChange={handleChange}
              />
              <datalist id="Remark3List">
                <option value="Area " />


              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark4">Remark 4 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark4"
                name="remark4"
                list="Remark4List"
                value={remark4}
                onChange={handleChange}
              />
              <datalist id="Remark4List">

                <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II,Commencement Certificate, Approved Drawing plan" />

              </datalist>
              <br />
            </th>
          </tr>
          <tr>
            <th colSpan={2}><label htmlFor="Remark5">Remark 5 :</label></th>
            <th colSpan={16}>
              <input
                type="text"
                id="Remark5"
                name="remark5"
                list="Remark5List"
                value={remark5}
                onChange={handleChange}
              />
              <datalist id="Remark5List">
                <option value="Unit number, Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
              </datalist>
              <br />
            </th>
          </tr>
        
          <tr>
            <td colSpan={2}> <name>Declartion :</name></td>
            <td colSpan="16"><p>I /We Hereby Declare That:<br></br>
              A.The Information Furnished Above Is True To The Best Of My/Our Knowledge And Belief.<br></br>
              B.Neither Me/We Nor My/Our Associate Have Any Director / Indirect Interest In The Advance Or Assets Valued <br></br>
              C.I/We Are Neither Related To The Owner Of The Property Which Is Being Valued Nor The Officials Of The Branch From Which The Borrower Proposes To Mortgage. The Property
              Being Valued/ Already Mortgaged To The Branch.<br></br>
              D.The property was physically inspected by me/us on <input type="text" placeholder='' className={styles.input} />
              .<br></br>
              E.The title deed(s) of the property under valuation is available with the bank.<br></br>
              F.The property is identified by us.<br></br>
              G.This valuation is prepared without any prejudice or bias to any person or institution.<br></br>
              H.This report is prepared based on available documents during my/our personal visit to the site and discussions made with the owner of the property.<br></br>
              I.The legal aspects are not considered in this valuation.<br></br>
              J.The value of land is taken into account by making due enquires in the locality and ascertaining the sales value of the Properties in the locality.<br></br>
              K.Any additions/alterations made to the property after the date of valuations shall not fall under the scope of this report.<br></br>
              L.We are neither the auditors to the owner of the property (ies) nor the firms, associate no are we the statutory auditors to the branch from which the loan is proposed to be availed / already availed.<br></br>
              M.Value varies with the purpose and the date. This report is not to be referred for the purpose is different other than valuation of mortgaged property.
            </p><br></br></td>
          </tr></table>

        <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <td colSpan={2}><name>Disclaimer :</name></td>
            <td colSpan="16">
              <p>I/We hereby declare that:<br></br>
                1 Our Engineer have personally inspected the property<br></br>
                2 I/We have no direct or Indirect Interest in the property valued<br></br>
                3 The information furnished above is true and correct to my/our knowledge<br></br>
                4 Compensation is not contingent upon rendering a specified value<br></br>
                5 Assistance was not received in the preparation of the appraisal.<br></br>
                6 Our Firm have no direct or indirect interest in the property valued<br></br>
                7 The information furnished in the report is true and correct to the best of our knowledge and belief and is based on the information furnished with the technical<br></br>
                8 The names of customer or builder are taken as per the technical and papers received with the technical and we don't take any liability regarding the same nor title clearance of the property<br></br>
                9 We are not responsible for the authentication of documents, clear title technical and other such related<br></br>
                10 Validity of the value worked out regarding the concerned property is for the period of 3 months from the date of the report.<br></br>

                Document Enl.: - As Above.<br></br>
                <br></br>
                <br></br>
                <br></br>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: "space-between", gap: "30px", marginTop: "15px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", gap: "15px", marginTop: "15px" }}>
                    <label for='dateOfReportRelease' style={{ margin: 0, width: "auto" }}>Date:</label>
                    <input type="text" placeholder='' className={styles.input} />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-start", gap: "15px", marginTop: "15px" }}>
                    <label for='dateOfReportRelease' style={{ margin: 0, width: "auto" }}>Place:</label>
                    <input type="text" placeholder='' className={styles.input} />
                  </div> <br></br></div><br></br>

                <p>
                  Name of valuer: VASTUVISHWA (Engg. Pankaj Bagul)
                </p><br></br>
                Registration No <br></br>
                .NSK/CCIT/34AB/PSB/337/42/CT-I/2020-21
              </p> </td>
          </tr>
          <tr>
            <td colSpan={2}><name>Disclaimer :</name></td>
            <td colSpan="16">
              <p>
                Disclaimer : The present report is issued only on the strength of information and documents provided by the client. The authenticity of information and document provided by the client is the sole liability of client, however the present valuation report is qualified in value and submitted from the records placed before us by the client “On as is where is basis” without any liability on the part of the undersigned. Our views expressed herein are based on specific information and documents provided by the client, and there is no assurance that a regulatory authority may not adopt a variant position. Changes in facts on account of information and documents provided by the client can result in different conclusions in respect of valuation. In any event, third party shall not be entitled to rely upon the views expressed herein or the figure of valuation without our prior written consent, and any reliance upon the same shall be restricted to the situation specifically referred to above. The present report shall not construed title clearance and existence of subject property, however the present report shall not have any evidentiary value.
              </p></td> </tr>

        </table>
        <table className={styles.reportTable} style={{ marginTop: '10px' }}>
          <tr>
            <td colSpan="18">
              <name>{formData.Uploadphotosatelitemap_label || 'Satellite Map'}:</name>
              {formData.Uploadphotosatelitemap ? (
                <div>
                  <img
                    src={formData.Uploadphotosatelitemap}
                    alt={formData.Uploadphotosatelitemap_label || 'Satellite Map'}
                    style={{ maxWidth: '100%', height: 'auto', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('Uploadphotosatelitemap')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='Uploadphotosatelitemap'>Upload photo satelite map:</label>
                  <input type='file' name='Uploadphotosatelitemap' id='Uploadphotosatelitemap' onChange={handleFileChange} />
                </>
              )}
              <br />
            </td>

          </tr>
        </table>
        <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr><td colSpan="18"><name>PHOTOGRAPHS OF PROPERTY:</name></td></tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoHall_label || 'Hall'}:</name>
              {formData.UploadphotoHall ? (
                <div>
                  <img
                    src={formData.UploadphotoHall}
                    alt={formData.UploadphotoHall_label || 'Hall'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoHall')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoHall'>Upload photo Hall:</label>
                  <input type='file' name='UploadphotoHall' id='UploadphotoHall' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoKichen_label || 'Kitchen'}:</name>
              {formData.UploadphotoKichen ? (
                <div>
                  <img
                    src={formData.UploadphotoKichen}
                    alt={formData.UploadphotoKichen_label || 'Kitchen'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoKichen')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoKichen'>Upload photo Kitchen:</label>
                  <input type='file' name='UploadphotoKichen' id='UploadphotoKichen' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>

          <tr>
            <td colSpan="9">
              <name>{formData.UploadphotoBedroom_label || 'Bedroom'}:</name>
              {formData.UploadphotoBedroom ? (
                <div>
                  <img
                    src={formData.UploadphotoBedroom}
                    alt={formData.UploadphotoBedroom_label || 'Bedroom'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoBedroom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoBedroom'>Upload photo Bedroom:</label>
                  <input type='file' name='UploadphotoBedroom' id='UploadphotoBedroom' onChange={handleFileChange} />
                </>
              )}
            </td>
            <td colSpan="9">
              <name>{formData.UploadphotoOtherRoom_label || 'Other Room'}:</name>
              {formData.UploadphotoOtherRoom ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherRoom}
                    alt={formData.UploadphotoOtherRoom_label || 'Other Room'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherRoom')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherRoom'>Upload photo other room:</label>
                  <input type='file' name='UploadphotoOtherRoom' id='UploadphotoOtherRoom' onChange={handleFileChange} />
                </>
              )}
            </td>
          </tr>
        </table>
        <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoOtherPhoto_label || 'Other Photo'}:</name>
              {formData.UploadphotoOtherPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoOtherPhoto}
                    alt={formData.UploadphotoOtherPhoto_label || 'Other Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoOtherPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoOtherPhoto'>Upload photo other photo:</label>
                  <input type='file' name='UploadphotoOtherPhoto' id='UploadphotoOtherPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>

            <th colSpan="9">
              <name>{formData.UploadphotoExternalPhoto_label || 'External Photo'}:</name>
              {formData.UploadphotoExternalPhoto ? (
                <div>
                  <img
                    src={formData.UploadphotoExternalPhoto}
                    alt={formData.UploadphotoExternalPhoto_label || 'External Photo'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoExternalPhoto')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoExternalPhoto'>Upload photo external photo:</label>
                  <input type='file' name='UploadphotoExternalPhoto' id='UploadphotoExternalPhoto' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoFrontSite_label || 'Front Site'}:</name>
              {formData.UploadphotoFrontSite ? (
                <div>
                  <img
                    src={formData.UploadphotoFrontSite}
                    alt={formData.UploadphotoFrontSite_label || 'Front Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoFrontSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoFrontSite'>Upload photo front site:</label>
                  <input type='file' name='UploadphotoFrontSite' id='UploadphotoFrontSite' onChange={handleFileChange} />
                </>
              )}
            </th>


            <th colSpan="9">
              <name>{formData.UploadphotoRoadSite_label || 'Road Site'}:</name>
              {formData.UploadphotoRoadSite ? (
                <div>
                  <img
                    src={formData.UploadphotoRoadSite}
                    alt={formData.UploadphotoRoadSite_label || 'Road Site'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoRoadSite')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoRoadSite'>Upload photo road site:</label>
                  <input type='file' name='UploadphotoRoadSite' id='UploadphotoRoadSite' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>
        </table>
        <table className={styles.reportTable} style={{ marginTop: '10px' }}>

          <tr>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}:</name>
              {formData.UploadphotoSelfieWithProperty ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithProperty}
                    alt={formData.UploadphotoSelfieWithProperty_label || 'Selfie with Property'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithProperty')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithProperty'>Upload photo selfie with property:</label>
                  <input type='file' name='UploadphotoSelfieWithProperty' id='UploadphotoSelfieWithProperty' onChange={handleFileChange} />
                </>
              )}
            </th>
            <th colSpan="9">
              <name>{formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}:</name>
              {formData.UploadphotoSelfieWithPerson ? (
                <div>
                  <img
                    src={formData.UploadphotoSelfieWithPerson}
                    alt={formData.UploadphotoSelfieWithPerson_label || 'Selfie with Person'}
                    data-fixed="true" style={{ width: '100%', height: '300px', objectFit: 'contain', backgroundColor: '#f5f5f5', marginTop: '10px' }}
                  />
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto('UploadphotoSelfieWithPerson')}
                    className={styles.deletePhotoButton}
                  >
                    Delete Photo
                  </button>
                </div>
              ) : (
                <>
                  <label htmlFor='UploadphotoSelfieWithPerson'>Upload photo selfie with person met at property:</label>
                  <input type='file' name='UploadphotoSelfieWithPerson' id='UploadphotoSelfieWithPerson' onChange={handleFileChange} />
                </>
              )}
            </th>
          </tr>

        </table>
      </div>
    </div>
  )
}