import React, { useState, useEffect } from 'react';
import styles from '../../components/au small finance/Ausmallfinanceform.module.css';
import axios from 'axios';
import { useNavigate, useLocation } from 'react-router-dom';
import StageCalculater from '../../components/stage calculater/StageCalculater';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/** Serialize form values for React Router state; map file fields to data URLs and align report keys. */
function buildReportPayload(data) {
    const out = {};

    // First, copy all original fields (PascalCase from backend)
    for (const [k, v] of Object.entries(data)) {
        if (v != null && v !== '') {
            out[k] = v;
        }
    }

    const copyIf = (from, to) => {
        if (out[from] != null && out[from] !== '') out[to] = out[from];
    };

    // Map PascalCase backend fields to camelCase frontend fields
    const fieldMappings = {
        'ApplicantsNames': 'applicantsName',
        'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
        'DateofSiteVisit': 'dateOfSiteVisit',
        'DateofReportrelease': 'dateOfReportRelease',
        'ProposalIdApplicationNo': 'proposalIdApplicationNo',
        'TransactionType': 'transactionType',
        'BranchnameID': 'branchNameId',
        'Requestfrom': 'requestFrom',
        'NameofCurrentOwnerSeller': 'nameOfCurrentOwnerSeller',
        'NameofthePersonmetAtasite': 'nameOfPersonMetAtSite',
        'ContactDetailsOfPersonmetAtsite': 'contactDetailsOfPersonMetAtSite',
        'AddressAsperTRF': 'addressAsPerTRF',
        'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
        'AddressasperActualAtsite': 'addressAsPerActualSite',
        'StatusHolding': 'statusHolding',
        'DeleveryAgency': 'deliveryAgency',
        'TypeofProperty': 'typeOfProperty',
        'NameoftheState': 'nameOfState',
        'MainLocality': 'mainLocality',
        'SubLocality': 'subLocality',
        'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
        'NearestLandmark': 'nearestLandmark',
        'Pincode': 'pincode',
        'Occupationstatus': 'occupationStatus',
        'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
        'NameoftheCityTownVillage': 'nameOfCityTownVillage',
        'RoofConstructionType': 'roofConstructionType',
        'TypeofStructure': 'typeOfStructure',
        'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
        'LocatedonfloorNo': 'locatedOnFloorNo',
        'ExternalFinishing': 'externalFinishing',
        'InternalFinishing': 'internalFinishing',
        'TypesofFlooring': 'typesOfFlooring',
        'PresentAgeofBuilding': 'presentAgeOfBuilding',
        'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
        'Latitude': 'latitude',
        'Longitude': 'longitude',
        'InfrastructureintheArea': 'infrastructureInArea',
        'AmenitiesintheArea': 'amenitiesInArea',
        'ClassofLocality': 'classOfLocality',
        'TypeOfRoad': 'typeOfRoad',
        'WidthOfRoad': 'widthOfRoad',
        'ElectricficationElectricpole': 'electrification',
        'DistanceFromBusStopKM': 'distanceFromBusStop',
        'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
        'DistanceFromMainMarketKM': 'distanceFromMainMarket',
        'PropertyfallsunderSeismicZone': 'seismicZone',
        'PropertyfallsunderFloodZone': 'floodZone',
        'PropertyfallsunderCycloneZone': 'cycloneZone',
        'Uploadphotosatelitemap': 'satelliteMap',
        'UploadphotoHall': 'hallPhoto',
        'UploadphotoKichen': 'kitchenPhoto',
        'UploadphotoBedroom': 'bedroomPhoto',
        'UploadphotoOtherroom': 'otherRoomPhoto',
        'UploadphotoOther': 'otherPhoto',
        'UploadphotoExternalPhoto': 'externalPhoto',
        'UploadphotoFrontSIte': 'frontSitePhoto',
        'UploadphotoRoadSIte': 'roadSitePhoto',
        'UploadphotoSelfiWithProperty': 'selfieWithProperty',
        'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
    };

    // Apply all field mappings
    for (const [from, to] of Object.entries(fieldMappings)) {
        copyIf(from, to);
    }

    // Additional mappings for special cases
    copyIf('RateRangeofinthelocality', 'RateRangeofinthelocality(RSpersq.ft.)');
    copyIf(
        'LocalityzoningtypeasperLatestDevelopmentMasterPlan',
        'Locality/zoning typeasperLatestDevelopmentMasterPlan'
    );

    // Legacy file mappings (keep for backward compatibility)
    const fileToReport = {
        satelliteMap: 'Uploadphotosatelitemap',
        hall: 'UploadphotoHall',
        kitchen: 'UploadphotoKichen',
        bedroom: 'UploadphotoBedroom',
        otherRoom: 'UploadphotoOtherRoom',
        otherPhoto: 'UploadphotoOtherPhoto',
        externalPhoto: 'UploadphotoExternalPhoto',
        frontSite: 'UploadphotoFrontSite',
        roadSite: 'UploadphotoRoadSite',
        selfieWithProperty: 'UploadphotoSelfieWithProperty',
        selfieWithPerson: 'UploadphotoSelfieWithPerson',
        firmBackgroundLogo: 'firmBackgroundLogo',
    };

    // Define photo labels for each field
    const photoLabels = {
        'Uploadphotosatelitemap': 'Satellite Map',
        'UploadphotoHall': 'Hall',
        'UploadphotoKichen': 'Kitchen',
        'UploadphotoBedroom': 'Bedroom',
        'UploadphotoOtherRoom': 'Other Room',
        'UploadphotoOtherPhoto': 'Other Photo',
        'UploadphotoExternalPhoto': 'External Photo',
        'UploadphotoFrontSite': 'Front Site',
        'UploadphotoRoadSite': 'Road Site',
        'UploadphotoSelfieWithProperty': 'Selfie with Property',
        'UploadphotoSelfieWithPerson': 'Selfie with Person'
    };

    // First pass: collect all uploaded photos with their original labels
    const uploadedPhotos = [];
    for (const [from, to] of Object.entries(fileToReport)) {
        if (out[from] != null && out[from] !== '') {
            uploadedPhotos.push({
                from,
                to,
                data: out[from],
                label: photoLabels[to] || to
            });
        }
    }

    // Second pass: fill placeholders in order with photos and labels
    // Define the order of photo placeholders
    const photoPlaceholders = [
        'Uploadphotosatelitemap',
        'UploadphotoHall',
        'UploadphotoKichen',
        'UploadphotoBedroom',
        'UploadphotoOtherRoom',
        'UploadphotoOtherPhoto',
        'UploadphotoExternalPhoto',
        'UploadphotoFrontSite',
        'UploadphotoRoadSite',
        'UploadphotoSelfieWithProperty',
        'UploadphotoSelfieWithPerson'
    ];

    let photoIndex = 0;
    for (const placeholder of photoPlaceholders) {
        if (photoIndex < uploadedPhotos.length) {
            // Assign the next uploaded photo to this placeholder
            out[placeholder] = uploadedPhotos[photoIndex].data;
            // Store the original label for this photo
            out[placeholder + '_label'] = uploadedPhotos[photoIndex].label;
            photoIndex++;
        }
    }

    console.log('=== buildReportPayload Complete ===');
    console.log('Input fields:', Object.keys(data).length);
    console.log('Output fields:', Object.keys(out).length);
    console.log('Sample mapped fields:', {
        applicantsName: out.applicantsName,
        dateOfTechnicalInitiation: out.dateOfTechnicalInitiation,
        proposalIdApplicationNo: out.proposalIdApplicationNo
    });

    return out;
}

export default function SMFGForm() {
    const [formData, setFormData] = useState({});
    const [isUploading, setIsUploading] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [savedFormId, setSavedFormId] = useState(null);
    const [saveMessage, setSaveMessage] = useState('');
    const [currentPage, setCurrentPage] = useState(1);
    const totalPages = 12;

    // Page titles for navigation
    const pageConfig = [
        { page: 1, title: 'General Information', section: 'general' },
        { page: 2, title: 'Basic Details', section: 'basic' },
        { page: 3, title: 'Boundaries', section: 'boundaries' },
        { page: 4, title: 'Area & Accommodation', section: 'area' },
        { page: 5, title: 'Building Approvals', section: 'approvals' },
        { page: 6, title: 'Property Valuation', section: 'valuation' },
        { page: 7, title: 'Specifications & Usage', section: 'specifications' },
        { page: 8, title: 'Stage of Construction', section: 'construction' },
        { page: 9, title: 'Guideline & Distress Value', section: 'guideline' },
        { page: 10, title: 'Remarks/Observations', section: 'remarks' },
        { page: 11, title: 'Declaration', section: 'declaration' },
        { page: 12, title: 'Photo Uploads', section: 'photos' }
    ];

    // Navigation handlers
    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handlePrevPage = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    };

    const handlePageClick = (page) => {
        setCurrentPage(page);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const [showCalculator, setShowCalculator] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    // Load existing form data if editing
    useEffect(() => {
        const loadFormData = async () => {
            const formId = location.state?.formId;
            if (formId) {
                try {
                    const response = await axios.get(`${API_BASE_URL}/ausmall-finance-form/${formId}`);

                    console.log('Form load response:', response.data); // Debug log

                    if (response.data.success && response.data.data) {
                        setSavedFormId(formId);
                        const loadedData = response.data.data;
                        console.log('Loaded form data from DB:', loadedData); // Debug log

                        // Convert PascalCase backend fields to camelCase frontend fields for display
                        const backendToFrontendMapping = {
                            'BankName': 'bankName',
                            'LoanAmount': 'loanAmount',
                            'NameofvaluationAgency': 'nameOfvaluationAgency',
                            'DateofTechnicalInitiation': 'dateOfTechnicalInitiation',
                            'ApplicantsNames': 'applicantsName',
                            'DateofSiteVisit': 'dateOfSiteVisit',
                            'Requestform': 'requestFrom',
                            'DateofReportrelease': 'dateOfReportRelease',
                            'ProposalIdApplicationNo': 'proposalIdApplicationNo',
                            'TransactionType': 'transactionType',
                            'BranchnameID': 'branchNameId',
                            'NameofCurrentOwnerSeller': 'currentOwnerSellerName',
                            'NameofthePersonmetAtasite': 'personMetAtSiteName',
                            'ContactDetailsOfPersonmetAtsite': 'contactNoForPersonMet',
                            'AddressAsperTRF': 'addressAsPerTRF',
                            'adressasperLegalDocuments': 'addressAsPerLegalDocuments',
                            'AddressasperActualAtsite': 'addressAsPerActualSite',
                            'StatusHolding': 'statusHolding',
                            'DeleveryAgency': 'deliveryAgency',
                            'TypeofProperty': 'typeOfProperty',
                            'NameoftheState': 'nameOfState',
                            'MainLocality': 'mainLocality',
                            'SubLocality': 'subLocality',
                            'StreetonwhichPropertyislocated': 'streetOnWhichPropertyIsLocated',
                            'NearestLandmark': 'nearestLandmark',
                            'Pincode': 'pincode',
                            'Occupationstatus': 'occupationStatus',
                            'LocalityzoningtypeasperlatestDevelopmentMasterPlan': 'localityZoningType',
                            'NameoftheCityTownVillage': 'nameOfCityTownVillage',
                            'RoofConstructionType': 'roofConstructionType',
                            'TypeofStructure': 'typeOfStructure',
                            'NumberofFloorsintheBuilding': 'numberOfFloorsInBuilding',
                            'LocatedonfloorNo': 'locatedOnFloorNo',
                            'ExternalFinishing': 'externalFinishing',
                            'InternalFinishing': 'internalFinishing',
                            'TypesofFlooring': 'typesOfFlooring',
                            'PresentAgeofBuilding': 'presentAgeOfBuilding',
                            'FuturePhysicalLifeofPropertyinyrs': 'futurePhysicalLife',
                            'Latitude': 'latitude',
                            'Longitude': 'longitude',
                            'InfrastructureintheArea': 'infrastructureInArea',
                            'AmenitiesintheArea': 'amenitiesInArea',
                            'ClassofLocality': 'classOfLocality',
                            'TypeOfRoad': 'typeOfRoad',
                            'WidthOfRoad': 'widthOfRoad',
                            'ElectricficationElectricpole': 'electrification',
                            'DistanceFromBusStopKM': 'distanceFromBusStop',
                            'DistanceFromRailwayStationKM': 'distanceFromRailwayStation',
                            'DistanceFromMainMarketKM': 'distanceFromMainMarket',
                            'PropertyfallsunderSeismicZone': 'seismicZone',
                            'PropertyfallsunderFloodZone': 'floodZone',
                            'PropertyfallsunderCycloneZone': 'cycloneZone',
                            'Uploadphotosatelitemap': 'satelliteMap',
                            'UploadphotoHall': 'hall',
                            'UploadphotoKichen': 'kitchen',
                            'UploadphotoBedroom': 'bedroom',
                            'UploadphotoOtherroom': 'otherRoom',
                            'UploadphotoOther': 'otherPhoto',
                            'UploadphotoExternalPhoto': 'externalPhoto',
                            'UploadphotoFrontSIte': 'frontSite',
                            'UploadphotoRoadSIte': 'roadSite',
                            'UploadphotoSelfiWithProperty': 'selfieWithProperty',
                            'UploadphotoSelfiWithpersonAtProperty': 'selfieWithPerson'
                        };

                        const convertedData = {};

                        // Convert backend fields to frontend fields
                        for (const [backendKey, frontendKey] of Object.entries(backendToFrontendMapping)) {
                            if (loadedData[backendKey] !== undefined && loadedData[backendKey] !== null && loadedData[backendKey] !== '') {
                                convertedData[frontendKey] = loadedData[backendKey];
                            }
                        }

                        // Also keep original PascalCase fields for compatibility
                        for (const [key, value] of Object.entries(loadedData)) {
                            if (!backendToFrontendMapping[key] && value !== undefined && value !== null && value !== '') {
                                convertedData[key] = value;
                            }
                        }

                        console.log('Converted data for frontend:', convertedData);
                        console.log('Photo fields loaded:', {
                            satelliteMap: convertedData.satelliteMap ? 'YES' : 'NO',
                            hall: convertedData.hall ? 'YES' : 'NO',
                            kitchen: convertedData.kitchen ? 'YES' : 'NO'
                        });

                        setFormData(convertedData);
                    } else {
                        console.error('Invalid response structure:', response.data);
                        alert('Failed to load form data: Invalid response format');
                    }
                } catch (error) {
                    console.error('Error loading form:', error);
                    console.error('Error details:', error.response?.data);
                    alert(`Failed to load form data: ${error.response?.data?.message || error.message}`);
                }
            }
        };
        loadFormData();
    }, [location.state]);

    const handleChange = (e) => {
        const { name, value, type, checked, files } = e.target;
        console.log(`Field changed: ${name} = ${value}`); // Debug log

        // Handle file inputs
        if (type === 'file' && files && files[0]) {
            const file = files[0];
            setFormData((prev) => ({ ...prev, [name]: file }));
            return;
        }

        if (type === 'checkbox') {
            setFormData((prev) => ({ ...prev, [name]: checked }));
            return;
        }

        // Update form data and calculate dependent fields
        setFormData((prev) => {
            const updated = { ...prev, [name]: value };

            // Auto-calculate TotalValue when SBUA or AdoptedRate changes
            if (name === 'SBUA' || name === 'AdoptedRate') {
                const sbua = parseFloat(name === 'SBUA' ? value : prev.SBUA) || 0;
                const adoptedRate = parseFloat(name === 'AdoptedRate' ? value : prev.AdoptedRate) || 0;

                console.log('Auto-calc triggered:', { name, value, sbua, adoptedRate }); // Debug

                // Calculate: SBUA × Adopted Rate = Total Value
                const totalValue = sbua * adoptedRate;

                console.log('Calculated TotalValue:', totalValue); // Debug

                // Only update if both values are present
                if (sbua > 0 && adoptedRate > 0) {
                    updated.TotalValue = totalValue.toFixed(2);
                    console.log('Updated TotalValue:', updated.TotalValue); // Debug
                } else if (sbua === 0 || adoptedRate === 0) {
                    updated.TotalValue = '0';
                }

                // Also recalculate TotalFairMarketValue (for Flat/Shop/Office) when SBUA or AdoptedRate changes
                const additionalsCost = parseFloat(prev.AdditionalsCost) || 0;
                const newTotalValue = parseFloat(updated.TotalValue) || 0;

                // Calculate: (SBUA × Adopted Rate) + Additional Cost = Total Fair Market Value
                const totalFairMarketValue = newTotalValue + additionalsCost;

                if (newTotalValue > 0 || additionalsCost > 0) {
                    updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);
                } else {
                    updated.TotalFairMarketValue = '0';
                }
            }

            // Auto-calculate TotalFairMarketValue (for Flat/Shop/Office) when TotalValue or AdditionalsCost changes
            if (name === 'TotalValue' || name === 'AdditionalsCost') {
                const totalValue = parseFloat(name === 'TotalValue' ? value : prev.TotalValue) || 0;
                const additionalsCost = parseFloat(name === 'AdditionalsCost' ? value : prev.AdditionalsCost) || 0;

                console.log('TotalValue + AdditionalsCost calculation:', {
                    name,
                    value,
                    totalValue,
                    additionalsCost
                }); // Debug

                // Calculate: Total Value + Additional Cost = Total Fair Market Value (for Flat/Shop/Office)
                const totalFairMarketValue = totalValue + additionalsCost;

                console.log('Calculated TotalFairMarketValue:', totalFairMarketValue); // Debug

                if (totalValue > 0 || additionalsCost > 0) {
                    updated.TotalFairMarketValue = totalFairMarketValue.toFixed(2);

                    console.log('Updated values:', {
                        TotalFairMarketValue: updated.TotalFairMarketValue
                    }); // Debug
                } else {
                    updated.TotalFairMarketValue = '0';
                }
            }

            // Auto-calculate TotalLandValue when LandPlotArea, RecommendedRate, or SpecialAmenities changes
            if (name === 'LandPlotArea' || name === 'RecommendedRate' || name === 'SpecialAmenities') {
                const landPlotArea = parseFloat(name === 'LandPlotArea' ? value : prev.LandPlotArea) || 0;
                const recommendedRate = parseFloat(name === 'RecommendedRate' ? value : prev.RecommendedRate) || 0;
                const specialAmenities = parseFloat(name === 'SpecialAmenities' ? value : prev.SpecialAmenities) || 0;

                // Calculate: (Land Area × Recommended Rate)  = Total Land Value
                const totalLandValue = (landPlotArea * recommendedRate) + specialAmenities;

                if (landPlotArea > 0 || recommendedRate > 0 || specialAmenities > 0) {
                    updated.TotalLandValue = totalLandValue.toFixed(2);
                } else {
                    updated.TotalLandValue = '0';
                }
            }

            // Auto-calculate Totalvalue when AdoptableBuiltUpArea or ConstructionCost changes
            if (name === 'AdoptableBuiltUpArea' || name === 'ConstructionCost') {
                const adoptableBuiltUpArea = parseFloat(name === 'AdoptableBuiltUpArea' ? value : prev.AdoptableBuiltUpArea) || 0;
                const constructionCost = parseFloat(name === 'ConstructionCost' ? value : prev.ConstructionCost) || 0;

                // Calculate: Adoptable Built-up Area × Construction Cost = Total Construction Value
                const totalConstructionValue = adoptableBuiltUpArea * constructionCost;

                if (adoptableBuiltUpArea > 0 || constructionCost > 0) {
                    updated.Totalvalue = totalConstructionValue.toFixed(2);
                } else {
                    updated.Totalvalue = '0';
                }
            }

            // Auto-calculate TotalFairMarketValues (for Independent House/Bungalow) when Totalvalue, TotalLandValue, or AdditionalCosts changes
            if (name === 'Totalvalue' || name === 'TotalLandValue' || name === 'AdditionalCosts') {
                const totalConstructionValue = parseFloat(name === 'Totalvalue' ? value : prev.Totalvalue) || 0;
                const totalLandValue = parseFloat(name === 'TotalLandValue' ? value : prev.TotalLandValue) || 0;
                const additionalCosts = parseFloat(name === 'AdditionalCosts' ? value : prev.AdditionalCosts) || 0;

                // Calculate: Total Land Value + Total Construction Value + Additional Amenities Cost = Total Fair Market Value (for Independent House/Bungalow)
                const totalFairMarketValueHouse = totalLandValue + totalConstructionValue + additionalCosts;

                if (totalConstructionValue > 0 || totalLandValue > 0 || additionalCosts > 0) {
                    updated.TotalFairMarketValues = totalFairMarketValueHouse.toFixed(2);
                } else {
                    updated.TotalFairMarketValues = '0';
                }
            }

            return updated;
        });
    };

    const handleImageChange = (fieldName, e) => {
        const file = e.target.files[0];
        if (file) {
            // Convert file to base64 data URL
            const reader = new FileReader();
            reader.onloadend = () => {
                setFormData(prev => ({
                    ...prev,
                    [fieldName]: reader.result // Store base64 data URL
                }));
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSaveDraft = async () => {
        setIsSaving(true);
        setSaveMessage('');
        try {

            // Convert camelCase frontend fields to PascalCase backend fields
            const convertedData = {};

            // Field name mapping from frontend (camelCase) to backend (PascalCase)
            const fieldMapping = {
                'bankName': 'BankName',
                'loanAmount': 'LoanAmount',
                'nameOfvaluationAgency': 'NameofvaluationAgency',
                'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
                'applicantsName': 'ApplicantsNames',
                'dateOfSiteVisit': 'DateofSiteVisit',
                'requestFrom': 'Requestform',
                'dateOfReportRelease': 'DateofReportrelease',
                'proposalIdApplicationNo': 'ProposalIdApplicationNo',
                'transactionType': 'TransactionType',
                'branchNameId': 'BranchnameID',
                'requestedFrom': 'Requestfrom',
                'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
                'personMetAtSiteName': 'NameofthePersonmetAtasite',
                'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
                'addressAsPerTRF': 'AddressAsperTRF',
                'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
                'addressAsPerActualSite': 'AddressasperActualAtsite',
                'statusHolding': 'StatusHolding',
                'deliveryAgency': 'DeleveryAgency',
                'typeOfProperty': 'TypeofProperty',
                'nameOfState': 'NameoftheState',
                'mainLocality': 'MainLocality',
                'subLocality': 'SubLocality',
                'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
                'nearestLandmark': 'NearestLandmark',
                'pincode': 'Pincode',
                'occupationStatus': 'Occupationstatus',
                'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
                'propertyUsage': 'propertyUsage',
                'propertyIdentified': 'propertyidentified',
                'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
                'propertyIdentifiedThrough': 'propertyidentifiedThrough',
                'nameOfCityTownVillage': 'NameoftheCityTownVillage',
                'roofConstructionType': 'RoofConstructionType',
                'typeOfStructure': 'TypeofStructure',
                'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
                'locatedOnFloorNo': 'LocatedonfloorNo',
                'externalFinishing': 'ExternalFinishing',
                'internalFinishing': 'InternalFinishing',
                'typesOfFlooring': 'TypesofFlooring',
                'presentAgeOfBuilding': 'PresentAgeofBuilding',
                'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
                'latitude': 'Latitude',
                'longitude': 'Longitude',
                'infrastructureInArea': 'InfrastructureintheArea',
                'amenitiesInArea': 'AmenitiesintheArea',
                'classOfLocality': 'ClassofLocality',
                'typeOfRoad': 'TypeOfRoad',
                'widthOfRoad': 'WidthOfRoad',
                'electrification': 'ElectricficationElectricpole',
                'distanceFromBusStop': 'DistanceFromBusStopKM',
                'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
                'distanceFromMainMarket': 'DistanceFromMainMarketKM',
                'seismicZone': 'PropertyfallsunderSeismicZone',
                'floodZone': 'PropertyfallsunderFloodZone',
                'cycloneZone': 'PropertyfallsunderCycloneZone',
                'satelliteMap': 'Uploadphotosatelitemap',
                'hall': 'UploadphotoHall',
                'kitchen': 'UploadphotoKichen',
                'bedroom': 'UploadphotoBedroom',
                'otherRoom': 'UploadphotoOtherroom',
                'otherPhoto': 'UploadphotoOther',
                'externalPhoto': 'UploadphotoExternalPhoto',
                'frontSite': 'UploadphotoFrontSIte',
                'roadSite': 'UploadphotoRoadSIte',
                'selfieWithProperty': 'UploadphotoSelfiWithProperty',
                'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
            };

            // Convert all fields
            for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
                if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
                    convertedData[backendKey] = formData[frontendKey];
                }
            }

            // Also include any fields that are already in PascalCase (from loaded data)
            for (const [key, value] of Object.entries(formData)) {
                if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
                    convertedData[key] = value;
                }
            }

            // Send all form data directly (model expects flat structure)
            const payload = {
                ...convertedData,
                status: 'draft'
            };

            console.log('=== SAVE DRAFT DEBUG ===');
            console.log('Form Data being saved:', formData);
            console.log('Converted payload being sent:', payload);
            console.log('Number of fields:', Object.keys(payload).length);

            let response;
            const token = localStorage.getItem('token');
            const headers = {
                'Content-Type': 'application/json'
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            if (savedFormId) {
                // Update existing draft
                response = await axios.put(
                    `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
                    payload,
                    { headers }
                );
                console.log('Update response:', response.data);
                setSaveMessage('Draft updated successfully!');
                alert('Draft updated successfully!');
            } else {
                // Create new draft
                response = await axios.post(
                    `${API_BASE_URL}/ausmall-finance-form/create`,
                    payload,
                    { headers }
                );
                console.log('Create response:', response.data);
                setSavedFormId(response.data.data._id);
                setSaveMessage('Draft saved successfully! You can continue editing or submit when ready.');
                alert('Draft saved successfully! You can continue editing or submit when ready.');
            }

            // DO NOT navigate - stay on the form page so user can continue editing
        } catch (error) {
            console.error('Error saving draft:', error);
            console.error('Error details:', error.response?.data);
            alert(`Failed to save draft: ${error.response?.data?.message || error.message}`);
        } finally {
            setIsSaving(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsUploading(true);

        console.log('=== FORM SUBMISSION STARTED ===');
        console.log('Current formData:', formData);
        console.log('Number of fields:', Object.keys(formData).length);

        try {
            // Convert camelCase frontend fields to PascalCase backend fields
            const convertedData = {};

            // Field name mapping from frontend (camelCase) to backend (PascalCase)
            const fieldMapping = {
                'bankName': 'BankName',
                'loanAmount': 'LoanAmount',
                'nameOfvaluationAgency': 'NameofvaluationAgency',
                'dateOfTechnicalInitiation': 'DateofTechnicalInitiation',
                'applicantsName': 'ApplicantsNames',
                'dateOfSiteVisit': 'DateofSiteVisit',
                'requestFrom': 'Requestform',
                'dateOfReportRelease': 'DateofReportrelease',
                'proposalIdApplicationNo': 'ProposalIdApplicationNo',
                'transactionType': 'TransactionType',
                'branchNameId': 'BranchnameID',
                'requestedFrom': 'Requestfrom',
                'currentOwnerSellerName': 'NameofCurrentOwnerSeller',
                'personMetAtSiteName': 'NameofthePersonmetAtasite',
                'contactNoForPersonMet': 'ContactDetailsOfPersonmetAtsite',
                'addressAsPerTRF': 'AddressAsperTRF',
                'addressAsPerLegalDocuments': 'adressasperLegalDocuments',
                'addressAsPerActualSite': 'AddressasperActualAtsite',
                'statusHolding': 'StatusHolding',
                'deliveryAgency': 'DeleveryAgency',
                'typeOfProperty': 'TypeofProperty',
                'nameOfState': 'NameoftheState',
                'mainLocality': 'MainLocality',
                'subLocality': 'SubLocality',
                'streetOnWhichPropertyIsLocated': 'StreetonwhichPropertyislocated',
                'nearestLandmark': 'NearestLandmark',
                'pincode': 'Pincode',
                'occupationStatus': 'Occupationstatus',
                'localityZoningType': 'LocalityzoningtypeasperlatestDevelopmentMasterPlan',
                'propertyUsage': 'propertyUsage',
                'propertyIdentified': 'propertyidentified',
                'propertyDemarcatedSeparately': 'propertyDemarcatedSeperatly',
                'propertyIdentifiedThrough': 'propertyidentifiedThrough',
                'nameOfCityTownVillage': 'NameoftheCityTownVillage',
                'roofConstructionType': 'RoofConstructionType',
                'typeOfStructure': 'TypeofStructure',
                'numberOfFloorsInBuilding': 'NumberofFloorsintheBuilding',
                'locatedOnFloorNo': 'LocatedonfloorNo',
                'externalFinishing': 'ExternalFinishing',
                'internalFinishing': 'InternalFinishing',
                'typesOfFlooring': 'TypesofFlooring',
                'presentAgeOfBuilding': 'PresentAgeofBuilding',
                'futurePhysicalLife': 'FuturePhysicalLifeofPropertyinyrs',
                'latitude': 'Latitude',
                'longitude': 'Longitude',
                'infrastructureInArea': 'InfrastructureintheArea',
                'amenitiesInArea': 'AmenitiesintheArea',
                'classOfLocality': 'ClassofLocality',
                'typeOfRoad': 'TypeOfRoad',
                'widthOfRoad': 'WidthOfRoad',
                'electrification': 'ElectricficationElectricpole',
                'distanceFromBusStop': 'DistanceFromBusStopKM',
                'distanceFromRailwayStation': 'DistanceFromRailwayStationKM',
                'distanceFromMainMarket': 'DistanceFromMainMarketKM',
                'seismicZone': 'PropertyfallsunderSeismicZone',
                'floodZone': 'PropertyfallsunderFloodZone',
                'cycloneZone': 'PropertyfallsunderCycloneZone',
                'satelliteMap': 'Uploadphotosatelitemap',
                'hall': 'UploadphotoHall',
                'kitchen': 'UploadphotoKichen',
                'bedroom': 'UploadphotoBedroom',
                'otherRoom': 'UploadphotoOtherroom',
                'otherPhoto': 'UploadphotoOther',
                'externalPhoto': 'UploadphotoExternalPhoto',
                'frontSite': 'UploadphotoFrontSIte',
                'roadSite': 'UploadphotoRoadSIte',
                'selfieWithProperty': 'UploadphotoSelfiWithProperty',
                'selfieWithPerson': 'UploadphotoSelfiWithpersonAtProperty'
            };

            // Convert all fields
            for (const [frontendKey, backendKey] of Object.entries(fieldMapping)) {
                if (formData[frontendKey] !== undefined && formData[frontendKey] !== null && formData[frontendKey] !== '') {
                    convertedData[backendKey] = formData[frontendKey];
                }
            }

            // Also include any fields that are already in PascalCase (from loaded data)
            for (const [key, value] of Object.entries(formData)) {
                if (!fieldMapping[key] && value !== undefined && value !== null && value !== '') {
                    convertedData[key] = value;
                }
            }

            // Update status to submitted and save to backend
            const payload = {
                ...convertedData,
                status: 'submitted'
            };

            console.log('Submitting form with status=submitted to backend...');

            const token = localStorage.getItem('token');
            const headers = {
                'Content-Type': 'application/json'
            };
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }

            let response;
            if (savedFormId) {
                // Update existing form with submitted status
                response = await axios.put(
                    `${API_BASE_URL}/ausmall-finance-form/${savedFormId}`,
                    payload,
                    { headers }
                );
                console.log('Form updated with submitted status:', response.data);
            } else {
                // Create new form with submitted status
                response = await axios.post(
                    `${API_BASE_URL}/ausmall-finance-form/create`,
                    payload,
                    { headers }
                );
                console.log('Form created with submitted status:', response.data);
                setSavedFormId(response.data.data._id);
            }

            // Build report payload for final report page
            const reportPayload = buildReportPayload(formData);

            console.log('Form data prepared for final report');
            console.log('Navigating to final report...');

            // Show success notification
            alert('Form submitted successfully! Redirecting to final report...');

            // Determine which final report to navigate to based on current path
            let reportRoute = '/Jana-report'; // default
            const currentPath = location.pathname;

            if (currentPath.includes('Sundaram')) {
                reportRoute = '/Sundaram-report';
            } else if (currentPath.includes('Cholamandalam')) {
                reportRoute = '/Cholamandalam-report';
            } else if (currentPath.includes('Godrejcapital')) {
                reportRoute = '/Godrejcapital-report';
            } else if (currentPath.includes('LandTfinance')) {
                reportRoute = '/LandTfinance-report';
            } else if (currentPath.includes('UgroCapital')) {
                reportRoute = '/UgroCapital-report';
            } else if (currentPath.includes('Nido')) {
                reportRoute = '/Nido-report';
            } else if (currentPath.includes('Idfc')) {
                reportRoute = '/Idfc-report';
            } else if (currentPath.includes('YesBank')) {
                reportRoute = '/YesBank-report';
            } else if (currentPath.includes('JalgaonBank')) {
                reportRoute = '/JalgaonBank-report';
            } else if (currentPath.includes('MotilalOswalBank')) {
                reportRoute = '/MotilalOswalBank-report';
            } else if (currentPath.includes('StarHousing')) {
                reportRoute = '/StarHousing-report';
            } else if (currentPath.includes('CapitalIndia')) {
                reportRoute = '/CapitalIndia-report';
            } else if (currentPath.includes('SvatantraHousingFinanceCorporation')) {
                reportRoute = '/SvatantraHousingFinanceCorporation-report';
            } else if (currentPath.includes('CreditSaisitionIndia')) {
                reportRoute = '/CreditSaisitionIndia-report';
            } else if (currentPath.includes('IflFinance')) {
                reportRoute = '/IflFinance-report';
            } else if (currentPath.includes('LaxmiIndiaFinance')) {
                reportRoute = '/LaxmiIndiaFinance-report';
            } else if (currentPath.includes('PeopleHomeFinance')) {
                reportRoute = '/PeopleHomeFinance-report';
            } else if (currentPath.includes('SitaraHousingFinance')) {
                reportRoute = '/SitaraHousingFinance-report';
            } else if (currentPath.includes('Smfg')) {
                reportRoute = '/Smfg-report';
            } else if (currentPath.includes('UnnatiFinserv')) {
                reportRoute = '/UnnatiFinserv-report';
            } else if (currentPath.includes('WesternCapital')) {
                reportRoute = '/WesternCapital-report';
            } else if (currentPath.includes('Jana')) {
                reportRoute = '/Jana-report';
            } else if (currentPath.includes('ausmallfinance')) {
                reportRoute = '/ausmallfinance-report';
            }

            console.log('Navigating to:', reportRoute);

            // Navigate to appropriate final report with formData
            navigate(reportRoute, {
                state: {
                    formData: reportPayload
                }
            });

        } catch (error) {
            console.error('Error submitting form:', error);
            console.error('Error details:', error.response?.data);
            alert(`Failed to submit form: ${error.response?.data?.message || error.message}`);
        } finally {
            setIsUploading(false);
        }
    };



    return (
        <div className={styles.container}>
            {/* Quick Access Navbar */}
            <nav className={styles.quickAccessNav}>
                <h3 className={styles.navTitle}>Quick Access Tools</h3>
                <div className={styles.quickAccessButtons}>
                    <a
                        href="https://mail.google.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.gmail}`}
                        title="Open Gmail"
                    >
                        <span className={styles.btnIcon}>✉</span>
                        <span>Gmail</span>
                    </a>
                    <a
                        href="https://web.whatsapp.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.whatsapp}`}
                        title="Open WhatsApp"
                    >
                        <span className={styles.btnIcon}>💬</span>
                        <span>WhatsApp</span>
                    </a>
                    <a
                        href="https://www.google.com/maps"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.maps}`}
                        title="Open Google Maps"
                    >
                        <span className={styles.btnIcon}>📍</span>
                        <span>Maps</span>
                    </a>
                    <a
                        href="https://chat.openai.com"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.chatgpt}`}
                        title="Open ChatGPT"
                    >
                        <span className={styles.btnIcon}>🤖</span>
                        <span>ChatGPT</span>
                    </a>
                    <a
                        href="https://eASR.igrmaharashtra.gov.in/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.esar}`}
                        title="Maharashtra eSAR Rates"
                    >
                        <span className={styles.btnIcon}>₹</span>
                        <span>eSAR Rates</span>
                    </a>
                    <a
                        href="https://maharera.maharashtra.gov.in"
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`${styles.quickAccessBtn} ${styles.maharera}`}
                        title="MahaRERA Search Project"
                    >
                        <span className={styles.btnIcon}>🏗</span>
                        <span>MahaRERA</span>
                    </a>
                    <button
                        type="button"
                        onClick={() => setShowCalculator(!showCalculator)}
                        className={`${styles.quickAccessBtn} ${styles.calculator}`}
                        title="Stage Calculator"
                    >
                        <span className={styles.btnIcon}>🧮</span>
                        <span>Stage Calculator</span>
                    </button>
                </div>
            </nav>

            {/* Stage Calculator Modal */}
            {showCalculator && (
                <div className={styles.calculatorModal}>
                    <div className={styles.calculatorModalContent}>
                        <button
                            className={styles.closeCalculator}
                            onClick={() => setShowCalculator(false)}
                            type="button"
                        >
                            ✕
                        </button>
                        <StageCalculater />
                    </div>
                </div>
            )}
            {/* Progress Bar */}
            <div className={styles.progressContainer}>
                <div className={styles.progressBar}>
                    <div
                        className={styles.progressBarFill}
                        style={{ width: `${((currentPage - 1) / (totalPages - 1)) * 100}%` }}
                    />
                    {pageConfig.map((config) => (
                        <div
                            key={config.page}
                            className={`${styles.progressStep} ${currentPage === config.page ? styles.active : ''
                                } ${currentPage > config.page ? styles.completed : ''}`}
                            onClick={() => handlePageClick(config.page)}
                        >
                            <div className={styles.stepCircle}>
                                {currentPage > config.page ? '' : config.page}
                            </div>
                            <span className={styles.stepLabel}>{config.title}</span>
                        </div>
                    ))}
                </div>
            </div>




            <form className={styles.form} onSubmit={handleSubmit}>

                <h2 className={styles.pageTitle}>TECHNICAL VALUVATION REPORT</h2>

                {/* Page Content Wrapper */}
                <div className={styles.pageContent}>
                    <h3 className={styles.pageTitle}>{pageConfig[currentPage - 1].title}</h3>
                    {/* PAGE 1: General Information */}
                    {currentPage === 1 && (
                        <>
                            <label htmlFor="bankName">Bank Name :</label><br />
                            <input
                                list="BankNameList"
                                name="bankName"
                                id="bankName"
                                className={styles.input}
                                value={formData.bankName || formData.BankName || ''}
                                onChange={handleChange}
                            />
                            <datalist id="BankNameList">
                                <option value="AU Small Finance Bank">AU Small Finance Bank</option>
                                <option value="HDFC Bank">HDFC Bank</option>
                                <option value="ICICI Bank">ICICI Bank</option>
                                <option value="State Bank of India">State Bank of India</option>
                                <option value="Axis Bank">Axis Bank</option>
                                <option value="Kotak Mahindra Bank">Kotak Mahindra Bank</option>
                                <option value="Yes Bank">Yes Bank</option>
                                <option value="IDFC First Bank">IDFC First Bank</option>
                                <option value="Other">Other</option>
                            </datalist><br />

                            <label htmlFor="loanAmount">Loan Amount (₹) :</label><br />
                            <input
                                type="number"
                                name="loanAmount"
                                id="loanAmount"
                                className={styles.input}
                                value={formData.loanAmount || formData.LoanAmount || ''}
                                onChange={handleChange}
                                placeholder="Enter loan amount"
                            /><br />

                            <div>
                                <label htmlFor="branchNameId">Branch name/ID :</label>
                                <input
                                    type="text"
                                    name="branchNameId"
                                    id="branchNameId"
                                    value={formData.branchNameId || formData.BranchNameId || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="transactionType">Type of Case :</label>
                                <input
                                    type="text"
                                    name="transactionType"
                                    id="transactionType"
                                    value={formData.transactionType || formData.TransactionType || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="dateOfTechnicalInitiation">Date of Initiation :</label>
                                <input
                                    type="text"
                                    name="dateOfTechnicalInitiation"
                                    id="dateOfTechnicalInitiation"
                                    value={formData.dateOfTechnicalInitiation || formData.DateOfTechnicalInitiation || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="dateOfSiteVisit">Date of Site Visit :</label>
                                <input
                                    type="text"
                                    name="dateOfSiteVisit"
                                    id="dateOfSiteVisit"
                                    value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="dateOfReportRelease">Date of Report release :</label>
                                <input
                                    type="text"
                                    name="dateOfReportRelease"
                                    id="dateOfReportRelease"
                                    value={formData.dateOfReportRelease || formData.DateOfReportRelease || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="personMetAtSiteName">Name of the person met at a site :</label>
                                <input
                                    type="text"
                                    name="personMetAtSiteName"
                                    id="personMetAtSiteName"
                                    value={formData.personMetAtSiteName || formData.PersonMetAtSiteName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="contactNoForPersonMet">Contact No for person met :</label>
                                <input
                                    type="number"
                                    name="contactNoForPersonMet"
                                    id="contactNoForPersonMet"
                                    value={formData.contactNoForPersonMet || formData.ContactNoForPersonMet || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="proposalIdApplicationNo">Loan A/c No :</label>
                                <input
                                    type="text"
                                    name="proposalIdApplicationNo"
                                    id="proposalIdApplicationNo"
                                    value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 2: Basic Details */}
                    {currentPage === 2 && (
                        <>
                            <div>
                                <span>BASIC DETAILS :</span>
                            </div>

                            <div>
                                <label htmlFor="applicantsName">Applicant/s Name/s :</label>
                                <input
                                    type="text"
                                    name="applicantsName"
                                    id="applicantsName"
                                    value={formData.applicantsName || formData.ApplicantsName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="currentOwnerSellerName">Name of the Owner :</label>
                                <input
                                    type="text"
                                    name="currentOwnerSellerName"
                                    id="currentOwnerSellerName"
                                    value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="typeOfProperty">Type of Property :</label>
                                <input
                                    list="TypeofPropertyList"
                                    name="typeOfProperty"
                                    id="typeOfProperty"
                                    value={formData.typeOfProperty || formData.TypeOfProperty || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="TypeofPropertyList">
                                    <option value="Flat" />
                                    <option value="Bungalow" />
                                    <option value="Row House" />
                                    <option value="Duplex" />
                                    <option value="Shop" />
                                    <option value="Godown" />
                                    <option value="Office" />
                                    <option value="Industrial" />
                                    <option value="Plot" />
                                    <option value="Under-Construction" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="PropertyUsage">Property Usage :</label>
                                <input
                                    list="PropertyUsageList"
                                    name="PropertyUsage"
                                    id="PropertyUsage"
                                    value={formData.PropertyUsage || formData.propertyUsage || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="PropertyUsageList">
                                    <option value="Residential" />
                                    <option value="Shop" />
                                    <option value="Gowdown" />
                                    <option value="Office" />
                                    <option value="Industrial" />
                                    <option value="Plot" />
                                    <option value="Commercial" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="addressAsPerActualSite">Address as per actual at site :</label>
                                <input
                                    type="text"
                                    name="addressAsPerActualSite"
                                    id="addressAsPerActualSite"
                                    value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="NearestLandmark">Nearest Landmark :</label>
                                <input
                                    type="text"
                                    name="NearestLandmark"
                                    id="NearestLandmark"
                                    value={formData.NearestLandmark || formData.nearestLandmark || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="addressAsPerLegalDocuments">Address as per Legal documents :</label>
                                <input
                                    type="text"
                                    name="addressAsPerLegalDocuments"
                                    id="addressAsPerLegalDocuments"
                                    value={formData.addressAsPerLegalDocuments || formData.AddressAsPerLegalDocuments || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="Latitude">Latitude :</label>
                                <input
                                    type="text"
                                    name="Latitude"
                                    id="Latitude"
                                    value={formData.Latitude || formData.latitude || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="Longitude">Longitude :</label>
                                <input
                                    type="text"
                                    name="Longitude"
                                    id="Longitude"
                                    value={formData.Longitude || formData.longitude || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="valuationDoneBefore">Has the valuator done valuation of this property before this? If yes, when, for whom? :</label>
                                <input
                                    list="ValuationDoneBeforeList"
                                    name="valuationDoneBefore"
                                    id="valuationDoneBefore"
                                    value={formData.valuationDoneBefore || formData.ValuationDoneBefore || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="ValuationDoneBeforeList">
                                    <option value="Yes" />
                                    <option value="No" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='Occupant'>Occupant</label>
                            </div>

                            <div>
                                <label htmlFor='OccupationStatus'>Vacant / Occupied :</label>
                                <input
                                    list="OccupationStatusList"
                                    name='OccupationStatus'
                                    id='OccupationStatus'
                                    value={formData.OccupationStatus || formData.occupationStatus || ''}
                                    onChange={handleChange}
                                />
                                <datalist id='OccupationStatusList'>
                                    <option value='Vacant' />
                                    <option value='Occupied' />
                                    <option value='Under-Construction' />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='occupantName'>Name of Occupant :</label>
                                <input
                                    type='text'
                                    name='occupantName'
                                    id='occupantName'
                                    value={formData.occupantName || formData.OccupantName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='occupiedSince'>Occupied Since (Year/Month) :</label>
                                <input
                                    type='text'
                                    name='occupiedSince'
                                    id='occupiedSince'
                                    value={formData.occupiedSince || formData.OccupiedSince || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='relationWithApplicant'>Relation with applicant :</label>
                                <input
                                    type='text'
                                    name='relationWithApplicant'
                                    id='relationWithApplicant'
                                    value={formData.relationWithApplicant || formData.RelationWithApplicant || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='Building details'>Building details</label>
                            </div>

                            <div>
                                <label htmlFor='PropertyDemarcatedSeparatly'>Property Demarcation :</label>
                                <input
                                    list="PropertyDemarcatedSeparatlyList"
                                    name='PropertyDemarcatedSeparatly'
                                    id='PropertyDemarcatedSeparatly'
                                    value={formData.PropertyDemarcatedSeparatly || formData.propertyDemarcatedSeparatly || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="PropertyDemarcatedSeparatlyList">
                                    <option value="Yes" />
                                    <option value="No" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='PropertyIdentifiedThrough'>Property Identified through :</label>
                                <input
                                    list='PropertyIdentifiedThroughList'
                                    name='PropertyIdentifiedThrough'
                                    id='PropertyIdentifiedThrough'
                                    value={formData.PropertyIdentifiedThrough || formData.propertyIdentifiedThrough || ''}
                                    onChange={handleChange}
                                />
                                <datalist id='PropertyIdentifiedThroughList'>
                                    <option value='Person met at Site' />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="TypeOfStructure">Type of Structure :</label>
                                <input
                                    list="TypeOfStructureList"
                                    name='TypeOfStructure'
                                    id='TypeOfStructure'
                                    value={formData.TypeOfStructure || formData.typeOfStructure || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="TypeOfStructureList">
                                    <option value="RCC" />
                                    <option value="Load Bearing" />
                                    <option value="Steel Structure with bricks wall And AC Sheet roofing" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='LandPlotArea'>Land /plot Area (in Sq.ft.) :</label>
                                <input
                                    type='text'
                                    name='LandPlotArea'
                                    id='LandPlotArea'
                                    value={formData.LandPlotArea || formData.landPlotArea || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="NoOfFloors">No. of Floors :</label>
                                <input
                                    list='NoOfFloorsList'
                                    name='NoOfFloors'
                                    id='NoOfFloors'
                                    value={formData.NoOfFloors || formData.noOfFloors || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="NoOfFloorsList">
                                    <option value="Ground + one" />
                                    <option value="Ground + two" />
                                    <option value="Ground + Three" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='LocatedOnFloor'>Floor Valued :</label>
                                <input
                                    type='number'
                                    name='LocatedOnFloor'
                                    id='LocatedOnFloor'
                                    value={formData.LocatedOnFloor || formData.locatedOnFloor || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='noOfUnitPerFloor'>No of unit per floor :</label>
                                <input
                                    type='text'
                                    name='noOfUnitPerFloor'
                                    id='noOfUnitPerFloor'
                                    value={formData.noOfUnitPerFloor || formData.NoOfUnitPerFloor || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='noOfLiftsSmfg'>No. of lifts :</label>
                                <input
                                    type='text'
                                    name='noOfLiftsSmfg'
                                    id='noOfLiftsSmfg'
                                    value={formData.noOfLiftsSmfg || formData.NoOfLiftsSmfg || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='Unit details'>Unit details</label>
                            </div>

                            <div>
                                <label htmlFor='noOfRooms'>No. of rooms :</label>
                                <input
                                    type='text'
                                    name='noOfRooms'
                                    id='noOfRooms'
                                    value={formData.noOfRooms || formData.NoOfRooms || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='Built-up Area / Super Built up area (Permissible Area)'>Built-up Area / Super Built up area (Permissible Area)</label>
                            </div>

                            <div>
                                <label htmlFor='floorArea'>Floor Area :</label>
                                <input
                                    type='text'
                                    name='floorArea'
                                    id='floorArea'
                                    value={formData.floorArea || formData.FloorArea || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='totalArea'>Total Area :</label>
                                <input
                                    type='text'
                                    name='totalArea'
                                    id='totalArea'
                                    value={formData.totalArea || formData.TotalArea || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='carpetAreaOfActual'>Carpet area (Of Actual Area) :</label>
                                <input
                                    type='text'
                                    name='carpetAreaOfActual'
                                    id='carpetAreaOfActual'
                                    value={formData.carpetAreaOfActual || formData.CarpetAreaOfActual || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='remarksOnView'>Remarks on view from property :</label>
                                <input
                                    type='text'
                                    name='remarksOnView'
                                    id='remarksOnView'
                                    value={formData.remarksOnView || formData.RemarksOnView || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="ExternalFinishing">Quality of construction, Excellent / Good/ Average :</label>
                                <input
                                    list="ExternalFinishingList"
                                    name='ExternalFinishing'
                                    id='ExternalFinishing'
                                    value={formData.ExternalFinishing || formData.externalFinishing || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="ExternalFinishingList">
                                    <option value="Average" />
                                    <option value="Fair" />
                                    <option value="Good" />
                                    <option value="Very Good" />
                                    <option value="Under-Construction" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="interiorsExteriors">Interiors / Exteriors, Excellent / Good / Average :</label>
                                <input
                                    list="InteriorsExteriorsList"
                                    name='interiorsExteriors'
                                    id='interiorsExteriors'
                                    value={formData.interiorsExteriors || formData.InteriorsExteriors || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="InteriorsExteriorsList">
                                    <option value="Average" />
                                    <option value="Fair" />
                                    <option value="Good" />
                                    <option value="Very Good" />
                                    <option value="Under-Construction" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='PresentAge'>Age of the property :</label>
                                <input
                                    type='number'
                                    name='PresentAge'
                                    id='PresentAge'
                                    value={formData.PresentAge || formData.presentAge || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='FuturePhysicalLife'>Residual life :</label>
                                <input
                                    type='number'
                                    name='FuturePhysicalLife'
                                    id='FuturePhysicalLife'
                                    value={formData.FuturePhysicalLife || formData.futurePhysicalLife || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='Location'>Location</label>
                            </div>

                            <div>
                                <label htmlFor='smfgTypeOfProperty'>Type of Property :</label>
                                <input
                                    list="SmfgTypeofPropertyList"
                                    name='smfgTypeOfProperty'
                                    id='smfgTypeOfProperty'
                                    value={formData.smfgTypeOfProperty || formData.SmfgTypeOfProperty || ''}
                                    onChange={handleChange}
                                />
                                <datalist id='SmfgTypeofPropertyList'>
                                    <option value="Flat" />
                                    <option value="Bungalow" />
                                    <option value="Row House" />
                                    <option value="Duplex" />
                                    <option value="Shop" />
                                    <option value="Godown" />
                                    <option value="Office" />
                                    <option value="Industrial" />
                                    <option value="Plot" />
                                    <option value="Under-Construction" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="ClassOfLocality">Class of Locality :</label>
                                <input
                                    list="ClassOfLocalityList"
                                    name='ClassOfLocality'
                                    id='ClassOfLocality'
                                    value={formData.ClassOfLocality || formData.classOfLocality || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="ClassOfLocalityList">
                                    <option value="High-end Class" />
                                    <option value="Upper-Mid-end Class" />
                                    <option value="Mid-end Class" />
                                    <option value="Lower Class" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="layoutStatus">Layout is (Developed/Developing / Under Developed) :</label>
                                <input
                                    list="LayoutStatusList"
                                    name='layoutStatus'
                                    id='layoutStatus'
                                    value={formData.layoutStatus || formData.LayoutStatus || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="LayoutStatusList">
                                    <option value="Developed" />
                                    <option value="Developing" />
                                    <option value="Under Developed" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='DistanceFromMainMarket'>Proximity to civic amenities/public transport(KM) :</label>
                                <input
                                    type='text'
                                    name='DistanceFromMainMarket'
                                    id='DistanceFromMainMarket'
                                    value={formData.DistanceFromMainMarket || formData.distanceFromMainMarket || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="isthepropertywithinmunicipalLimit">Property within Municipal/Panchayat/ Village Limits '</label>
                                <input
                                    list="MunicipalLimitList"
                                    name='isthepropertywithinmunicipalLimit'
                                    id='isthepropertywithinmunicipalLimit'
                                    value={formData.isthepropertywithinmunicipalLimit || formData.IsthepropertywithinmunicipalLimit || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="MunicipalLimitList">
                                    <option value="Municipal" />
                                    <option value="Panchayat/" />
                                    <option value="Village Limits /" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="municipalCorporationName">Name of Municipal Corporation/ Panchayat /Village Limits '</label>
                                <input
                                    type='text'
                                    name='municipalCorporationName'
                                    id='municipalCorporationName'
                                    value={formData.municipalCorporationName || formData.MunicipalCorporationName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='distanceFromVillageLimits'>Distance from Village Limits (If not falling under Village Limit) :</label>
                                <input
                                    type='text'
                                    name='distanceFromVillageLimits'
                                    id='distanceFromVillageLimits'
                                    value={formData.distanceFromVillageLimits || formData.DistanceFromVillageLimits || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="TypeOfRoad">Site/Road Access, Concrete/Bitumen/WBM/ Mud :</label>
                                <input
                                    list="TypeOfRoadList"
                                    name='TypeOfRoad'
                                    id='TypeOfRoad'
                                    value={formData.TypeOfRoad || formData.typeOfRoad || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="TypeOfRoadList">
                                    <option value="Concrete" />
                                    <option value="Bitumen" />
                                    <option value="WBM" />
                                    <option value="Mud" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='basicAmenitiesSmfg'>Availability of basic amenities (Water, Sewer, Electrical, Road) :</label>
                                <input
                                    list="BasicAmenitiesSmfgList"
                                    name='basicAmenitiesSmfg'
                                    id='basicAmenitiesSmfg'
                                    value={formData.basicAmenitiesSmfg || formData.BasicAmenitiesSmfg || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="BasicAmenitiesSmfgList">
                                    <option value='Available' />
                                    <option value='Not Available' />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="marketability">Marketability, Good/Fair/Average :</label>
                                <input
                                    list="MarketabilityList"
                                    name='marketability'
                                    id='marketability'
                                    value={formData.marketability || formData.Marketability || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="MarketabilityList">
                                    <option value="Average" />
                                    <option value="Fair" />
                                    <option value="Good" />
                                    <option value="Very Good" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='electricityGasConnectionNo'>Electricity/Gas Connection No.:</label>
                                <input
                                    type='text'
                                    name='electricityGasConnectionNo'
                                    id='electricityGasConnectionNo'
                                    value={formData.electricityGasConnectionNo || formData.ElectricityGasConnectionNo || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 3: Boundaries */}
                    {currentPage === 3 && (
                        <>
                            <div>
                                <lable>Boundaries as Per Documents & Site :</lable>
                            </div>

                            <div>
                                <label>Boundaries As Per Site</label>
                            </div>

                            

                            <div>
                                <lable>East</lable>
                                <input
                                    type="text"
                                    name="eastAsPerDocument"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.eastAsPerDocument || formData.EastAsPerDocument || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <lable>West</lable>
                                <input
                                    type="text"
                                    name="westAsPerDocument"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.westAsPerDocument || formData.WestAsPerDocument || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <lable>North</lable>
                                <input
                                    type="text"
                                    name="northAsPerDocument"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.northAsPerDocument || formData.NorthAsPerDocument || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <lable>South</lable>
                                <input
                                    type="text"
                                    name="southAsPerDocument"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.southAsPerDocument || formData.SouthAsPerDocument || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <lable>Actual At Site :</lable>
                            </div>

                            <div>
                                <lable>East</lable>
                                <input
                                    type="text"
                                    name="eastActualAtSite"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.eastActualAtSite || formData.EastActualAtSite || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <lable>West</lable>
                                <input
                                    type="text"
                                    name="westActualAtSite"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.westActualAtSite || formData.WestActualAtSite || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <lable>North</lable>
                                <input
                                    type="text"
                                    name="northActualAtSite"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.northActualAtSite || formData.NorthActualAtSite || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <lable>South</lable>
                                <input
                                    type="text"
                                    name="southActualAtSite"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.southActualAtSite || formData.SouthActualAtSite || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='BoundariesMatching'>Boundaries Matching :</label>
                                <input
                                    list='BoundariesMatchingList'
                                    type='text'
                                    name='BoundariesMatching'
                                    id='BoundariesMatching'
                                    value={formData.BoundariesMatching || formData.boundariesMatching || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="BoundariesMatchingList">
                                    <option value="Yes" />
                                    <option value="No" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='ReasonForNonMatching'>If No,then reason theron :</label>
                                <input
                                    type='text'
                                    name='ReasonForNonMatching'
                                    id='ReasonForNonMatching'
                                    value={formData.ReasonForNonMatching || formData.reasonForNonMatching || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 4: Area & Accommodation Details */}
                    {currentPage === 4 && (
                        <>
                            <div>
                                <label htmlFor='Areas'>Area</label>
                            </div>

                            {/* ACTUAL SECTION */}
                            <div>
                                <label htmlFor='actualBaseArea'> Actual Basement Area.</label>
                                <input
                                    type="text"
                                    name="actualBaseArea"
                                    id="actualBaseArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.actualBaseArea || formData.ActualBaseArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='actualStiltArea'>Actual Stilt Area</label>
                                <input
                                    type="text"
                                    name="actualStiltArea"
                                    id="actualStiltArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.actualStiltArea || formData.ActualStiltArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='actualGroundArea'>ActualGround Floor Area </label>
                                <input
                                    type="text"
                                    name="actualGroundArea"
                                    id="actualGroundArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.actualGroundArea || formData.ActualGroundArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='actualFirstArea'>Actual First Floor Area</label>
                                <input
                                    type="text"
                                    name="actualFirstArea"
                                    id="actualFirstArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.actualFirstArea || formData.ActualFirstArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='actualSecondArea'>Actual Second Floor Area</label>
                                <input
                                    type="text"
                                    name="actualSecondArea"
                                    id="actualSecondArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.actualSecondArea || formData.ActualSecondArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='actualThirdArea'>Actual Third Floor Area</label>
                                <input
                                    type="text"
                                    name="actualThirdArea"
                                    id="actualThirdArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.actualThirdArea || formData.ActualThirdArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='actualFourthAboveArea'>Actual Fourth Floor Above Area</label>
                                <input
                                    type="text"
                                    name="actualFourthAboveArea"
                                    id="actualFourthAboveArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.actualFourthAboveArea || formData.ActualFourthAboveArea || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* PERMISSIBLE SECTION */}
                            <div>
                                <label>Permissible Area</label>
                            </div>
                            <div>
                                <label htmlFor='permissibleBaseArea'> Permissible Basement Area</label>
                                <input
                                    type="text"
                                    name="permissibleBaseArea"
                                    id="permissibleBaseArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.permissibleBaseArea || formData.PermissibleBaseArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='permissibleStiltArea'> Permissible Stilt Area </label>
                                <input
                                    type="text"
                                    name="permissibleStiltArea"
                                    id="permissibleStiltArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.permissibleStiltArea || formData.PermissibleStiltArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='permissibleGroundArea'> Permissible Ground Floor Area </label>
                                <input
                                    type="text"
                                    name="permissibleGroundArea"
                                    id="permissibleGroundArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.permissibleGroundArea || formData.PermissibleGroundArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='permissibleFirstArea'> Permissible First Floor Area </label>
                                <input
                                    type="text"
                                    name="permissibleFirstArea"
                                    id="permissibleFirstArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.permissibleFirstArea || formData.PermissibleFirstArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='permissibleSecondArea'> Permissible Second Floor Area</label>
                                <input
                                    type="text"
                                    name="permissibleSecondArea"
                                    id="permissibleSecondArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.permissibleSecondArea || formData.PermissibleSecondArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='permissibleThirdArea'> Permissible Third Floor Area</label>
                                <input
                                    type="text"
                                    name="permissibleThirdArea"
                                    id="permissibleThirdArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.permissibleThirdArea || formData.PermissibleThirdArea || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='permissibleFourthAboveArea'>Permissible Fourth & Above Floor Area</label>
                                <input
                                    type="text"
                                    name="permissibleFourthAboveArea"
                                    id="permissibleFourthAboveArea"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.permissibleFourthAboveArea || formData.PermissibleFourthAboveArea || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* EXTRA COVERAGE SECTION */}
                            <div>
                                <label>Extra Coverage(in %)</label>
                            </div>
                            <div>
                                <label htmlFor='extraCoverageBase'>Extra Coverage Basement Area </label>
                                <input
                                    type="text"
                                    name="extraCoverageBase"
                                    id="extraCoverageBase"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.extraCoverageBase || formData.ExtraCoverageBase || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='extraCoverageStilt'> Extra Coverage Stilt Area</label>
                                <input
                                    type="text"
                                    name="extraCoverageStilt"
                                    id="extraCoverageStilt"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.extraCoverageStilt || formData.ExtraCoverageStilt || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='extraCoverageGround'> Extra Coverage Ground Floor Area </label>
                                <input
                                    type="text"
                                    name="extraCoverageGround"
                                    id="extraCoverageGround"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.extraCoverageGround || formData.ExtraCoverageGround || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='extraCoverageFirst'> Extra Coverage First Floor </label>
                                <input
                                    type="text"
                                    name="extraCoverageFirst"
                                    id="extraCoverageFirst"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.extraCoverageFirst || formData.ExtraCoverageFirst || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='extraCoverageSecond'> Extra Coverage Second Floor Area </label>
                                <input
                                    type="text"
                                    name="extraCoverageSecond"
                                    id="extraCoverageSecond"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.extraCoverageSecond || formData.ExtraCoverageSecond || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='extraCoverageThird'> Extra Coverage Third Floor Area</label>
                                <input
                                    type="text"
                                    name="extraCoverageThird"
                                    id="extraCoverageThird"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.extraCoverageThird || formData.ExtraCoverageThird || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='extraCoverageFourthAbove'>Extra Coverage Fourth & Above Floor Area</label>
                                <input
                                    type="text"
                                    name="extraCoverageFourthAbove"
                                    id="extraCoverageFourthAbove"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.extraCoverageFourthAbove || formData.ExtraCoverageFourthAbove || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='totalActualSqFt'>Total Actual Area (In Sq.ft) :</label>
                                <input
                                    type='text'
                                    name='totalActualSqFt'
                                    id='totalActualSqFt'
                                    value={formData.totalActualSqFt || formData.TotalActualSqFt || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='totalPermissibleSqFt'>Total Permissible Area (In Sq.ft):</label>
                                <input
                                    type='text'
                                    name='totalPermissibleSqFt'
                                    id='totalPermissibleSqFt'
                                    value={formData.totalPermissibleSqFt || formData.TotalPermissibleSqFt || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='saleableSqFt'>Saleable  Area (In Sq.ft) :</label>
                                <input
                                    type='text'
                                    name='saleableSqFt'
                                    id='saleableSqFt'
                                    value={formData.saleableSqFt || formData.SaleableSqFt || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='compositeExtraCoverage'>Composite Extra Coverage's Area :</label>
                                <input
                                    type='text'
                                    name='compositeExtraCoverage'
                                    id='compositeExtraCoverage'
                                    value={formData.compositeExtraCoverage || formData.CompositeExtraCoverage || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 5: Building Approvals & Related Documents */}
                    {currentPage === 5 && (
                        <>
                            <div>
                                <label htmlFor="SANCTION PLAN APPROVAL & OTHER DOCUMENTS DETAILS:">SANCTION PLAN APPROVAL & OTHER DOCUMENTS DETAILS:</label>
                            </div>
                            <div>
                                <label htmlFor='BuildingSanctionApprovedPlanDetails'>Sanctioned plans verified with approval no :</label>
                                <input
                                    type='text'
                                    name='BuildingSanctionApprovedPlanDetails'
                                    id='BuildingSanctionApprovedPlanDetails'
                                    value={formData.BuildingSanctionApprovedPlanDetails || formData.buildingSanctionApprovedPlanDetails || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='documentsProvided'>Property Documents verified (as per / tech initiation) :</label>
                                <input
                                    type='text'
                                    name='documentsProvided'
                                    id='documentsProvided'
                                    value={formData.documentsProvided || formData.DocumentsProvided || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="statusHolding">Ownership type/, Freehold / Lease hold :</label>
                                <input
                                    list="StatusHoldingList"
                                    name='statusHolding'
                                    id='statusHolding'
                                    value={formData.statusHolding || formData.StatusHolding || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="StatusHoldingList">
                                    <option value="Free Hold" />
                                    <option value="Lease Holding" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor='IfPlansNotAvailable'>Construction as per approved Building plan/Bye Laws :</label>
                                <input
                                    type='text'
                                    name='IfPlansNotAvailable'
                                    id='IfPlansNotAvailable'
                                    value={formData.IfPlansNotAvailable || formData.ifPlansNotAvailable || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='LayoutplanDetails'>Permissible usage allows as per master plans :</label>
                                <input
                                    type='text'
                                    name='LayoutplanDetails'
                                    id='LayoutplanDetails'
                                    value={formData.LayoutplanDetails || formData.layoutplanDetails || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor="AnyRiskOfDemolition">Is the property in demolition list, if yes Details :</label>
                                <input
                                    list="DemolitionRiskList"
                                    name='AnyRiskOfDemolition'
                                    id='AnyRiskOfDemolition'
                                    value={formData.AnyRiskOfDemolition || formData.anyRiskOfDemolition || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="DemolitionRiskList">
                                    <option value="YES" />
                                    <option value="NO" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="DegreeOfRiskAssociated">Risk of demolition :</label>
                                <input
                                    list="DegreeOfRiskList"
                                    name='DegreeOfRiskAssociated'
                                    id='DegreeOfRiskAssociated'
                                    value={formData.DegreeOfRiskAssociated || formData.degreeOfRiskAssociated || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="DegreeOfRiskList">
                                    <option value="Low" />
                                    <option value="High" />
                                </datalist>
                            </div>
                        </>
                    )}

                    {/* PAGE 6: Property Valuation */}
                    {currentPage === 6 && (
                        <>
                            <div>
                                <label htmlFor='(A) Description of Constructed Area and Rates'>(A) Description of Constructed Area and Rates</label>
                            </div>
                            <div>
                                <label>(A)Land Value:</label>
                            </div>
                            <div>
                                <label>Area :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_Land_Area'
                                    placeholder='Area'
                                    className={styles.input}
                                    value={formData.SMFG_Land_Area || formData.smfg_Land_Area || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Rate (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_Land_Rate'
                                    placeholder='Rate (in Rs.)'
                                    className={styles.input}
                                    value={formData.SMFG_Land_Rate || formData.smfg_Land_Rate || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Amount (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_Land_Amt'
                                    placeholder='Auto'
                                    className={styles.input}
                                    value={formData.SMFG_Land_Amt || formData.smfg_Land_Amt || ''}
                                    readOnly
                                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                                />
                            </div>

                            <div>
                                <label>Construction Value (G.FSq.ft) :</label>
                            </div>
                             <div>
                                <label>Area :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_GF_Area'
                                    placeholder='Area'
                                    className={styles.input}
                                    value={formData.SMFG_GF_Area || formData.smfg_GF_Area || ''}
                                    onChange={handleChange}
                                />
                            </div>
                              <div>
                                <label>Rate (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_GF_Rate'
                                    placeholder='Rate (in Rs.)'
                                    className={styles.input}
                                    value={formData.SMFG_GF_Rate || formData.smfg_GF_Rate || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Amount (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_GF_Amt'
                                    placeholder='Auto'
                                    className={styles.input}
                                    value={formData.SMFG_GF_Amt || formData.smfg_GF_Amt || ''}
                                    readOnly
                                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                                />
                            </div>

                            <div>
                                <label>Construction Value (F.F Sq.ft) :</label>
                            </div>
                             <div>
                                <label>Area :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_FF_Area'
                                    placeholder='Area'
                                    className={styles.input}
                                    value={formData.SMFG_FF_Area || formData.smfg_FF_Area || ''}
                                    onChange={handleChange}
                                />
                            </div>
                              <div>
                                <label>Rate (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_FF_Rate'
                                    placeholder='Rate (in Rs.)'
                                    className={styles.input}
                                    value={formData.SMFG_FF_Rate || formData.smfg_FF_Rate || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Amount (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_FF_Amt'
                                    placeholder='Auto'
                                    className={styles.input}
                                    value={formData.SMFG_FF_Amt || formData.smfg_FF_Amt || ''}
                                    readOnly
                                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                                />
                            </div>

                            <div>
                                <label>Construction Value (S.F Sq.ft) :</label>
                            </div>
                             <div>
                                <label>Area :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_SF_Area'
                                    placeholder='Area'
                                    className={styles.input}
                                    value={formData.SMFG_SF_Area || formData.smfg_SF_Area || ''}
                                    onChange={handleChange}
                                />
                            </div>
                              <div>
                                <label>Rate (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_SF_Rate'
                                    placeholder='Rate (in Rs.)'
                                    className={styles.input}
                                    value={formData.SMFG_SF_Rate || formData.smfg_SF_Rate || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Amount (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_SF_Amt'
                                    placeholder='Auto'
                                    className={styles.input}
                                    value={formData.SMFG_SF_Amt || formData.smfg_SF_Amt || ''}
                                    readOnly
                                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                                />
                            </div>

                            <div>
                                <label>Composite Value (in case of Flat) :</label>
                            </div>
                             <div>
                                <label>Area :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_Composite_Area'
                                    placeholder='Area'
                                    className={styles.input}
                                    value={formData.SMFG_Composite_Area || formData.smfg_Composite_Area || ''}
                                    onChange={handleChange}
                                />
                            </div>
                              <div>
                                <label>Rate (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_Composite_Rate'
                                    placeholder='Rate (in Rs.)'
                                    className={styles.input}
                                    value={formData.SMFG_Composite_Rate || formData.smfg_Composite_Rate || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Amount (in Rs.):</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_Composite_Amt'
                                    placeholder='Auto'
                                    className={styles.input}
                                    value={formData.SMFG_Composite_Amt || formData.smfg_Composite_Amt || ''}
                                    readOnly
                                    style={{ backgroundColor: '#f0fff0', fontWeight: 'bold' }}
                                />
                            </div>

                            <div>
                                <label>Total Amount</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name='SMFG_Total_Amt'
                                    placeholder='Auto'
                                    className={styles.input}
                                    value={formData.SMFG_Total_Amt || formData.smfg_Total_Amt || ''}
                                    readOnly
                                    style={{ backgroundColor: '#fffbe6', fontWeight: 'bold', color: '#b45309' }}
                                />
                            </div>

                            <div>
                                <label>(B)Value of Extra Amenities</label>
                            </div>

                            <div>
                                <label htmlFor='carParkingValue'>Car Parking (if any)</label>
                                <input
                                    type="text"
                                    name="carParkingValue"
                                    id="carParkingValue"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.carParkingValue || formData.CarParkingValue || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='interiorsValue'>Interiors</label>
                                <input
                                    type="text"
                                    name="interiorsValue"
                                    id="interiorsValue"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.interiorsValue || formData.InteriorsValue || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label htmlFor='othersAmenityValue'>Others</label>
                                <input
                                    type="text"
                                    name="othersAmenityValue"
                                    id="othersAmenityValue"
                                    placeholder=''
                                    className={styles.input}
                                    value={formData.othersAmenityValue || formData.OthersAmenityValue || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='AdditionalCosts'>Total Amenities charges (in Rs.) :</label>
                                <input
                                    type='text'
                                    name='AdditionalCosts'
                                    id='AdditionalCosts'
                                    value={formData.AdditionalCosts || formData.additionalCosts || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 7: Specifications & Usage */}
                    {currentPage === 7 && (
                        <>
                            <div>
                                <label htmlFor="RoofConstruction">Roof Construction :</label>
                                <input
                                    list="RoofConstructionList"
                                    name='RoofConstruction'
                                    id='RoofConstruction'
                                    value={formData.RoofConstruction || formData.roofConstruction || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="RoofConstructionList">
                                    <option value="RCC" />
                                    <option value="Load Bearing" />
                                    <option value="Under-Construction" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="typeOfMasonry">Type of masonry(Brick/Stone / Concrete) :</label>
                                <input
                                    list="TypeOfMasonryList"
                                    name='typeOfMasonry'
                                    id='typeOfMasonry'
                                    value={formData.typeOfMasonry || formData.TypeOfMasonry || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="TypeOfMasonryList">
                                    <option value="Brick" />
                                    <option value="Stone" />
                                    <option value="Concrete" />
                                </datalist>
                            </div>

                            <div>
                                <label htmlFor="TypesOfFlooring">Types of flooring :</label>
                                <input
                                    list="TypesOfFlooringList"
                                    name='TypesOfFlooring'
                                    id='TypesOfFlooring'
                                    value={formData.TypesOfFlooring || formData.typesOfFlooring || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="TypesOfFlooringList">
                                    <option value="Vitrified" />
                                    <option value="Granite" />
                                    <option value="Marble" />
                                    <option value="Italian Marble Flooring" />
                                    <option value="Mosaic tile" />
                                    <option value="Kota" />
                                </datalist>
                            </div>

                            <div>
                                <label>FLOOR WISE DETAILS OF USAGE OF PROPERTY:</label>
                            </div>

                        

                            {/* BASEMENT */}
                            <div>
                                <label>Basement Floor:</label>
                            </div>
                             <div>
                                <label>Basement Floor Usage:</label>
                            </div>

                            <div>
                                <input
                                    type="text"
                                    name="basementUsage"
                                    placeholder='Usage'
                                    className={styles.input}
                                    value={formData.basementUsage || formData.BasementUsage || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Basement Floor Units:</label>
                            </div>
                            
                            <div>
                                <input
                                    type="text"
                                    name="basementUnits"
                                    placeholder='Units'
                                    className={styles.input}
                                    value={formData.basementUnits || formData.BasementUnits || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Basement Floor Tenancy Year:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="basementTenancyYear"
                                    placeholder='Yr of Tenancy'
                                    className={styles.input}
                                    value={formData.basementTenancyYear || formData.BasementTenancyYear || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Basement Floor Rental Assessment :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="basementRentalAssessment"
                                    placeholder='Rental Assessment'
                                    className={styles.input}
                                    value={formData.basementRentalAssessment || formData.BasementRentalAssessment || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* GROUND */}
                            <div>
                                <label>Ground Floor</label>
                            </div>
                            
                               <div>
                                <label>Ground Floor Usage:</label>
                            </div>

                            <div>
                                <input
                                    type="text"
                                    name="groundUsage"
                                    placeholder='Usage'
                                    className={styles.input}
                                    value={formData.groundUsage || formData.GroundUsage || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label>Ground Floor Units:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="groundUnits"
                                    placeholder='Units'
                                    className={styles.input}
                                    value={formData.groundUnits || formData.GroundUnits || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Ground Floor Tenancy Year:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="groundTenancyYear"
                                    placeholder='Yr of Tenancy'
                                    className={styles.input}
                                    value={formData.groundTenancyYear || formData.GroundTenancyYear || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Ground Floor Rental Assessment :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="groundRentalAssessment"
                                    placeholder='Rental Assessment'
                                    className={styles.input}
                                    value={formData.groundRentalAssessment || formData.GroundRentalAssessment || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* FIRST */}
                            <div>
                                <label>First Floor</label>
                            </div>
                             <div>
                                <label>First Floor Usage:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="firstUsage"
                                    placeholder='Usage'
                                    className={styles.input}
                                    value={formData.firstUsage || formData.FirstUsage || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label>First Floor Units:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="firstUnits"
                                    placeholder='Units'
                                    className={styles.input}
                                    value={formData.firstUnits || formData.FirstUnits || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>First Floor Tenancy Year:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="firstTenancyYear"
                                    placeholder='Yr of Tenancy'
                                    className={styles.input}
                                    value={formData.firstTenancyYear || formData.FirstTenancyYear || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>First Floor Rental Assessment :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="firstRentalAssessment"
                                    placeholder='Rental Assessment'
                                    className={styles.input}
                                    value={formData.firstRentalAssessment || formData.FirstRentalAssessment || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* SECOND */}
                            <div>
                                <label>Second Floor</label>
                            </div>
                             <div>
                                <label>Second Floor Usage:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="secondUsage"
                                    placeholder='Usage'
                                    className={styles.input}
                                    value={formData.secondUsage || formData.SecondUsage || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label>Second Floor Units:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="secondUnits"
                                    placeholder='Units'
                                    className={styles.input}
                                    value={formData.secondUnits || formData.SecondUnits || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Second Floor Tenancy Year:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="secondTenancyYear"
                                    placeholder='Yr of Tenancy'
                                    className={styles.input}
                                    value={formData.secondTenancyYear || formData.SecondTenancyYear || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Second Floor Rental Assessment :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="secondRentalAssessment"
                                    placeholder='Rental Assessment'
                                    className={styles.input}
                                    value={formData.secondRentalAssessment || formData.SecondRentalAssessment || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* THIRD */}
                            <div>
                                <label>Third Floor</label>
                            </div>
                             <div>
                                <label>Third Floor Usage:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="thirdUsage"
                                    placeholder='Usage'
                                    className={styles.input}
                                    value={formData.thirdUsage || formData.ThirdUsage || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label>Third Floor Units:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="thirdUnits"
                                    placeholder='Units'
                                    className={styles.input}
                                    value={formData.thirdUnits || formData.ThirdUnits || ''}
                                    onChange={handleChange}
                                />       
                            </div>
                             <div>
                                <label>Third Floor Rental Assessment :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="thirdTenancyYear"
                                    placeholder='Yr of Tenancy'
                                    className={styles.input}
                                    value={formData.thirdTenancyYear || formData.ThirdTenancyYear || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Third Floor Rental Assessment :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="thirdRentalAssessment"
                                    placeholder='Rental Assessment'
                                    className={styles.input}
                                    value={formData.thirdRentalAssessment || formData.ThirdRentalAssessment || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label>4th/above Floor </label>
                            </div>
                             <div>
                                <label>4th/above Floor Usage:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="fourthAboveUsage"
                                    placeholder='Usage'
                                    className={styles.input}
                                    value={formData.fourthAboveUsage || formData.FourthAboveUsage || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div>
                                <label>4th/above Floor Units:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="fourthAboveUnits"
                                    placeholder='Units'
                                    className={styles.input}
                                    value={formData.fourthAboveUnits || formData.FourthAboveUnits || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>4th/above Floor Tenancy Year:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="fourthAboveTenancyYear"
                                    placeholder='Yr of Tenancy'
                                    className={styles.input}
                                    value={formData.fourthAboveTenancyYear || formData.FourthAboveTenancyYear || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>4th/above Floor Rental Assessment :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="fourthAboveRentalAssessment"
                                    placeholder='Rental Assessment'
                                    className={styles.input}
                                    value={formData.fourthAboveRentalAssessment || formData.FourthAboveRentalAssessment || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 8: Stage of Construction */}
                    {currentPage === 8 && (
                        <>
                            <div>
                                <label>Stage of construction :</label>
                            </div>
                            <div>
                                <label>Completed % :</label>
                            </div>
                            <div>
                                <label> Foundation/Plinth LevelCompleted % :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="foundationCompleted"
                                    placeholder='Completed %'
                                    className={styles.input}
                                    value={formData.foundationCompleted || formData.FoundationCompleted || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Recommended %:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="foundationRecommended"
                                    placeholder='Recommended %'
                                    className={styles.input}
                                    value={formData.foundationRecommended || formData.FoundationRecommended || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label>Lintel/Column/Brick work</label>
                            </div>
                            <div>
                                <label>Completed % :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="lintelCompleted"
                                    placeholder='Completed %'
                                    className={styles.input}
                                    value={formData.lintelCompleted || formData.LintelCompleted || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Recommended %:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="lintelRecommended"
                                    placeholder='Recommended %'
                                    className={styles.input}
                                    value={formData.lintelRecommended || formData.LintelRecommended || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label>Roof/Slab Level :</label>
                            </div>
                            <div>
                                <label>Completed % :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="roofCompleted"
                                    placeholder='Completed %'
                                    className={styles.input}
                                    value={formData.roofCompleted || formData.RoofCompleted || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Recommended %:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="roofRecommended"
                                    placeholder='Recommended %'
                                    className={styles.input}
                                    value={formData.roofRecommended || formData.RoofRecommended || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label>Plastering/Flooring/Finishes & Fixtures Level :</label>
                            </div>
                            <div>
                                <label>Completed % :</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="plasteringCompleted"
                                    placeholder='Completed %'
                                    className={styles.input}
                                    value={formData.plasteringCompleted || formData.PlasteringCompleted || ''}
                                    onChange={handleChange}
                                />
                            </div>
                             <div>
                                <label>Recommended %:</label>
                            </div>
                            <div>
                                <input
                                    type="text"
                                    name="plasteringRecommended"
                                    placeholder='Recommended %'
                                    className={styles.input}
                                    value={formData.plasteringRecommended || formData.PlasteringRecommended || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='deliveryAgency'>% Completed :</label>
                                <input
                                    type='text'
                                    name='deliveryAgency'
                                    id='deliveryAgency'
                                    value={formData.deliveryAgency || formData.DeliveryAgency || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 9: Guideline & Distress/Forced sale Value */}
                    {currentPage === 9 && (
                        <>
                            <div>
                                <label htmlFor='TotalFairMarketValues'> Market Value of Property as on date of After Completion Valuation (in Rs.) (A+B) :</label>
                                <input
                                    type='text'
                                    name='TotalFairMarketValues'
                                    id='TotalFairMarketValues'
                                    value={formData.TotalFairMarketValues || formData.totalFairMarketValues || ''}
                                    readOnly
                                    style={{ backgroundColor: '#fffbe6', fontWeight: 'bold', color: '#b45309' }}
                                />
                            </div>

                            <div>
                                <label htmlFor='TotalRealizableValue'>Final Market Value as on date (If UC) as per stage of construction :</label>
                                <input
                                    type='text'
                                    name='TotalRealizableValue'
                                    id='TotalRealizableValue'
                                    value={formData.TotalRealizableValue || formData.totalRealizableValue || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='ForcedSaleValue'>Forced Sale Value (in Rs.):</label>
                                <input
                                    type='text'
                                    name='ForcedSaleValue'
                                    id='ForcedSaleValue'
                                    value={formData.ForcedSaleValue || formData.forcedSaleValue || ''}
                                    readOnly
                                    style={{ backgroundColor: '#f0f4ff', fontWeight: 'bold', color: '#1d4ed8' }}
                                />
                            </div>

                            <div>
                                <label htmlFor='GovernmentGuidelineLand'>Circle/Govt. approved Rate (in Rs.) :</label>
                                <input
                                    type='text'
                                    name='GovernmentGuidelineLand'
                                    id='GovernmentGuidelineLand'
                                    value={formData.GovernmentGuidelineLand || formData.governmentGuidelineLand || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='AverageRental'>Approx. Rentals in case of 100% complete property (in Rs.) :</label>
                                <input
                                    type='text'
                                    name='AverageRental'
                                    id='AverageRental'
                                    value={formData.AverageRental || formData.averageRental || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 10: Remarks/Observations */}
                    {currentPage === 10 && (
                        <>
                            <div>
                                <span>Remarks/Observation :</span>
                            </div>

                            {[1, 2, 3, 4, 5].map(n => (
                                <div key={n}>
                                    <label htmlFor={`Remark${n}`}>Remark {n} :</label>
                                    <input
                                        type="text"
                                        id={`Remark${n}`}
                                        name={`remark${n}`}
                                        list={`Remark${n}List`}
                                        value={formData[`remark${n}`] || formData[`Remark${n}`] || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id={`Remark${n}List`}>
                                        <option value="Subjected property 2BHK Residential flat in floor No 2" />
                                        <option value="Address - " />
                                        <option value="Area " />
                                        <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II, Commencement Certificate, Approved Drawing plan" />
                                        <option value="Unit number, Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
                                    </datalist>
                                </div>
                            ))}
                        </>
                    )}

                    {/* PAGE 11: Declaration */}
                    {currentPage === 11 && (
                        <>
                            <div>
                                <span>Declartion :</span>
                                <p>
                                    1.The property is physically inspected by our Engineer/Representative.<br />
                                    2.We have no direct/indirect interest in the property valued.<br />
                                    3.The information furnished above is true & correct to the best of our knowledge and belief and takes account information and or document submitted or shown to us by the client.<br />
                                    4.The ownership papers/sale deeds may please be verified at your end to ascertain the right title & area.<br />
                                    5.The fair market value indicated in the report is an opinion of the value prevailing on the date of the said report and is based on market feedback on values of similar properties. The client is free to obtain other independent opinions on the same. The fair market value of such properties/localities may increase or decrease depending on the future market conditions and scenarios. This report does not certify or confirm any ownership or title of the property that has been valued.<br />
                                    <br />
                                    <br />
                                    <br />
                                    <br />
                                    (Authorized Signature)
                                </p>
                            </div>

                            <div>
                                <label htmlFor='proposalIdApplicationNo'>Ref No. :</label>
                                <input
                                    type='text'
                                    name='proposalIdApplicationNo'
                                    id='proposalIdApplicationNo'
                                    value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='applicantsName'>Applicant/s Name/s :</label>
                                <input
                                    type='text'
                                    name='applicantsName'
                                    id='applicantsName'
                                    value={formData.applicantsName || formData.ApplicantsName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <label htmlFor='addressAsPerActualSite'>Address as per actual at site :</label>
                                <input
                                    type='text'
                                    name='addressAsPerActualSite'
                                    id='addressAsPerActualSite'
                                    value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 12: Photo Uploads */}
                    {currentPage === 12 && (
                        <>
                            <h3>Satellite Map :</h3>
                            <label htmlFor="satelliteMap">Upload photo satelite map</label><br />
                            <input
                                type="file"
                                id="satelliteMap"
                                className={styles.fileInput}
                                name="satelliteMap"
                                accept="image/*"
                                onChange={(e) => handleImageChange("satelliteMap", e)}
                            />
                            {formData.satelliteMap && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.satelliteMap} alt="Satellite Map Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <h4>PHOTOGRAPHS OF PROPERTY</h4>
                            <label htmlFor="hall">Upload photo Hall</label><br />
                            <input
                                type="file"
                                id="hall"
                                className={styles.fileInput}
                                name="hall"
                                accept="image/*"
                                onChange={(e) => handleImageChange("hall", e)}
                            />
                            {formData.hall && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.hall} alt="Hall Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="kitchen">Upload photo Kichen :</label><br />
                            <input
                                type="file"
                                id="kitchen"
                                className={styles.fileInput}
                                name="kitchen"
                                accept="image/*"
                                onChange={(e) => handleImageChange("kitchen", e)}
                            />
                            {formData.kitchen && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.kitchen} alt="Kitchen Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="bedroom">Upload photo Bedroom :</label><br />
                            <input
                                type="file"
                                id="bedroom"
                                className={styles.fileInput}
                                name="bedroom"
                                accept="image/*"
                                onChange={(e) => handleImageChange("bedroom", e)}
                            />
                            {formData.bedroom && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.bedroom} alt="Bedroom Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="otherRoom">Upload photo other room :</label><br />
                            <input
                                type="file"
                                id="otherRoom"
                                className={styles.fileInput}
                                name="otherRoom"
                                accept="image/*"
                                onChange={(e) => handleImageChange("otherRoom", e)}
                            />
                            {formData.otherRoom && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.otherRoom} alt="Other Room Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="otherPhoto">Upload photo other photo :</label><br />
                            <input
                                type="file"
                                id="otherPhoto"
                                className={styles.fileInput}
                                name="otherPhoto"
                                accept="image/*"
                                onChange={(e) => handleImageChange("otherPhoto", e)}
                            />
                            {formData.otherPhoto && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.otherPhoto} alt="Other Photo Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />
                            <label htmlFor="externalPhoto">Upload photo external photo :</label><br />
                            <input
                                type="file"
                                id="externalPhoto"
                                className={styles.fileInput}
                                name="externalPhoto"
                                accept="image/*"
                                onChange={(e) => handleImageChange("externalPhoto", e)}
                            />
                            {formData.externalPhoto && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.externalPhoto} alt="External Photo Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="frontSite">Upload photo front site :</label><br />
                            <input
                                type="file"
                                id="frontSite"
                                className={styles.fileInput}
                                name="frontSite"
                                accept="image/*"
                                onChange={(e) => handleImageChange("frontSite", e)}
                            />
                            {formData.frontSite && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.frontSite} alt="Front Site Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="roadSite">Upload photo road site :</label><br />
                            <input
                                type="file"
                                id="roadSite"
                                className={styles.fileInput}
                                name="roadSite"
                                accept="image/*"
                                onChange={(e) => handleImageChange("roadSite", e)}
                            />
                            {formData.roadSite && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.roadSite} alt="Road Site Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="selfieWithProperty">Upload photo selfie with property :</label><br />
                            <input
                                type="file"
                                id="selfieWithProperty"
                                name="selfieWithProperty"
                                accept="image/*"
                                className={styles.fileInput}
                                onChange={(e) => handleImageChange("selfieWithProperty", e)}
                            />
                            {formData.selfieWithProperty && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.selfieWithProperty} alt="Selfie with Property Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                            <label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label><br />
                            <input
                                type="file"
                                id="selfieWithPerson"
                                className={styles.fileInput}
                                name="selfieWithPerson"
                                accept="image/*"
                                onChange={(e) => handleImageChange("selfieWithPerson", e)}
                            />
                            {formData.selfieWithPerson && (
                                <div className={styles.imagePreview}>
                                    <img src={formData.selfieWithPerson} alt="Selfie with Person Preview" className={styles.previewImage} />
                                </div>
                            )}
                            <br />

                        </>
                    )}

                </div>
                {/* End of Page Content */}

                {/* Navigation Buttons */}
                <div className={styles.navigationButtons}>
                    <button
                        type="button"
                        onClick={handlePrevPage}
                        disabled={currentPage === 1}
                        className={`${styles.navBtn} ${styles.prevBtn}`}
                    >
                        ← Previous
                    </button>

                    <div className={styles.submitRow}>
                        <button
                            type="button"
                            className={styles.saveDraftBtn}
                            onClick={handleSaveDraft}
                            disabled={isSaving || isUploading}
                        >
                            {isSaving ? "Saving..." : "Save Draft"}
                        </button>
                        {currentPage === totalPages && (
                            <button
                                type="submit"
                                className={styles.submitBtn}
                                disabled={isUploading || isSaving}
                            >
                                {isUploading ? "Submitting..." : "Submit"}
                            </button>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={handleNextPage}
                        disabled={currentPage === totalPages}
                        className={`${styles.navBtn} ${styles.nextBtn}`}
                    >
                        Next →
                    </button>
                </div>

                {saveMessage && (
                    <div className={styles.saveMessage}>
                        {saveMessage}
                    </div>
                )}

            </form>

        </div>
    )
}

