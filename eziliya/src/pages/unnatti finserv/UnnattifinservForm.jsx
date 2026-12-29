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

export default function UnnattifinservForm() {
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
        { page: 7, title: 'Flat/Shop Valuation', section: 'flat-valuation' },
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
          value={formData.bankName || formData.BankName || ""}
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
          value={formData.loanAmount || formData.LoanAmount || ""}
          onChange={handleChange}
          placeholder="Enter loan amount"
        /><br />

        <div>
          <lable>VALUATION REPORT</lable>
        </div>

        <div>
          <label htmlFor="proposalIdApplicationNo">Application. No. : </label>
          <input
            type="text"
            name="proposalIdApplicationNo"
            id="proposalIdApplicationNo"
            value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ""}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="dateOfSiteVisit">Date of inspection :</label>
          <input
            type="text"
            name="dateOfSiteVisit"
            id="dateOfSiteVisit"
            value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ""}
            onChange={handleChange}
          />
        </div>

        <div>
          <label htmlFor="dateOfReportRelease">Date of Report :</label>
          <input
            type="text"
            name="dateOfReportRelease"
            id="dateOfReportRelease"
            value={formData.dateOfReportRelease || formData.DateOfReportRelease || ""}
            onChange={handleChange}
          />
        </div>

<div>
  <lable> General details</lable>
</div>

<div>
  <label htmlFor="transactionType">Transaction type :</label>
  <input
    type="text"
    name="transactionType"
    id="transactionType"
    value={formData.transactionType || formData.TransactionType || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="applicantsName">Name of current applicant :</label>
  <input
    type="text"
    name="applicantsName"
    id="applicantsName"
    value={formData.applicantsName || formData.ApplicantsName || ""}
    onChange={handleChange}
  />
</div>

<div>

  <label htmlFor="currentOwnerSellerName">Name of Current Owner/Seller :</label>
  <input
    type="text"
    name="currentOwnerSellerName"
    id="currentOwnerSellerName"
    value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="addressAsPerLegalDocuments">Property address (as per docs) :</label>
  <input
    type="text"
    name="addressAsPerLegalDocuments"
    id="addressAsPerLegalDocuments"
    value={formData.addressAsPerLegalDocuments || formData.AddressAsPerLegalDocuments || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="addressAsPerActualSite">Property address (on inspection) with Pin code :</label>
  <input
    type="text"
    name="addressAsPerActualSite"
    id="addressAsPerActualSite"
    value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="NearestLandmark">Nearest Landmark :</label>
  <input
    type="text"
    name="NearestLandmark"
    id="NearestLandmark"
    value={formData.nearestLandmark || formData.NearestLandmark || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="Latitude">Latitude :</label>
  <input
    type="text"
    name="Latitude"
    id="Latitude"
    value={formData.latitude || formData.Latitude || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="Longitude">Longitude :</label>
  <input
    type="text"
    name="Longitude"
    id="Longitude"
    value={formData.longitude || formData.Longitude || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="personMetAtSiteName">Name of the person met at a site :</label>
  <input
    type="text"
    name="personMetAtSiteName"
    id="personMetAtSiteName"
    value={formData.personMetAtSiteName || formData.PersonMetAtSiteName || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="contactNoForPersonMet">Contact No for person met :</label>
  <input
    type="number"
    name="contactNoForPersonMet"
    id="contactNoForPersonMet"
    value={formData.contactNoForPersonMet || formData.ContactNoForPersonMet || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="OccupationStatus">Property currently occupied by (owner/self/tenant/vacant) :</label>
  <input
    list="Occupation Status"
    name="OccupationStatus"
    id="OccupationStatus"
    value={formData.occupationStatus || formData.OccupationStatus || ""}
    onChange={handleChange}
  />
  <datalist id="Occupation Status">
    <option value="self" />
    <option value="tenant" />
    <option value="vacant" />
    <option value="owner" />
  </datalist>
</div>

<div>
  <label htmlFor="requestFrom">If occupied, then since when:</label>
  <input
    type="text"
    name="requestFrom"
    id="requestFrom"
    value={formData.requestFrom || formData.RequestFrom || formData.Requestfrom || ""}
    onChange={handleChange}
  />
</div>
      </>
    )}

    {/* PAGE 2: Basic Details */}
    {currentPage === 2 && (
      <>
<div>

  <lable>Surrounding locality details</lable>
</div>

<div>
  <label htmlFor="Pincode">With in the Limitation of :</label>
  <input
    type="text"
    name="Pincode"
    id="Pincode"
    value={formData.pincode || formData.Pincode || ""}
    onChange={handleChange}
  />
</div>

<div>
  <lable>Habitation & Vicinity ( Surrounding Area )</lable>
</div>

<div>
  <label htmlFor="DistanceFromRailwayStation">Distance from Railway Station(KM) :</label>
  <input
    type="text"
    name="DistanceFromRailwayStation"
    id="DistanceFromRailwayStation"
    value={formData.distanceFromRailwayStation || formData.DistanceFromRailwayStation || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="DistanceFromBusStop">Distance from Bus Stop(KM) :</label>
  <input
    type="text"
    name="DistanceFromBusStop"
    id="DistanceFromBusStop"
    value={formData.distanceFromBusStop || formData.DistanceFromBusStop || ""}
    onChange={handleChange}
  />
</div>

    <div>
      <label htmlFor="nearestHospitalKm">Nearest Hospital with(KM) :</label>
      <input
        type="text"
        name="nearestHospitalKm"
        id="nearestHospitalKm"
        value={formData.nearestHospitalKm || formData.NearestHospitalKm || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="nearestAirportKm">Nearest Airport with KM:</label>
      <input
        type="text"
        name="nearestAirportKm"
        id="nearestAirportKm"
        value={formData.nearestAirportKm || formData.NearestAirportKm || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="ClassOfLocality">Class of Locality :</label>
      <input
        list="Class of Locality"
        name="ClassOfLocality"
        id="ClassOfLocality"
        value={formData.classOfLocality || formData.ClassOfLocality || ""}
        onChange={handleChange}
      />
      <datalist id="Class of Locality">
        <option value="High-end Class"></option>
        <option value="Upper-Mid-end Class"></option>
        <option value="Mid-end Class"></option>
        <option value="Lower Class"></option>
      </datalist>
    </div>

    <div>
      <label htmlFor="TypeOfRoad">Type of Road :</label>
      <input
        list="Type of Road"
        name="TypeOfRoad"
        id="TypeOfRoad"
        value={formData.typeOfRoad || formData.TypeOfRoad || ""}
        onChange={handleChange}
      />
      <datalist id="Type of Road">
        <option value="Concrete"></option>
        <option value="Tar"></option>
        <option value="WBM"></option>
        <option value="Pandhan Road"></option>
      </datalist>
    </div>

    <div>
      <label htmlFor="WidthOfRoad">Width of Road :(Fit)</label>
      <input
        list="Width of Road(Fit)"
        name="WidthOfRoad"
        id="WidthOfRoad"
        value={formData.widthOfRoad || formData.WidthOfRoad || ""}
        onChange={handleChange}
      />
      <datalist id="Width of Road(Fit)">
        <option value="5 feet"></option>
        <option value="10 Feet"></option>
        <option value="15 fett"></option>
        <option value="20 feet"></option>
      </datalist>
    </div>

    <div>
      <label htmlFor="PropertyIdentifiable">
        Availability of Amenities such as Drinking water, Drainage Line, electricity, etc. and from. :
      </label>
      <input
        list="PropertyIdentifiableList"
        name="PropertyIdentifiable"
        id="PropertyIdentifiable"
        value={formData.propertyIdentifiable || formData.PropertyIdentifiable || ""}
        onChange={handleChange}
      />
      <datalist id="PropertyIdentifiableList">
        <option value="Yes">AVAILABLE</option>
        <option value="No">NOT AVAILABLE</option>
      </datalist>
    </div>

    <div>
      <lable>Property details : </lable>
    </div>

    <div>
      <label htmlFor="deliveryAgency">Description of property :</label>
      <input
        type="text"
        name="deliveryAgency"
        id="deliveryAgency"
        value={formData.deliveryAgency || formData.DeliveryAgency || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="typeOfProperty">Type of Property :</label>
      <input
        list="TypeofProperty"
        name="typeOfProperty"
        id="typeOfProperty"
        value={formData.typeOfProperty || formData.TypeOfProperty || ""}
        onChange={handleChange}
      />
      <datalist id="TypeofProperty">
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
      </datalist>
    </div>

    <div>
      <label htmlFor="PropertyUsage">Property Usage :</label>
      <input
        list="PropertyUsageList"
        name="PropertyUsage"
        id="PropertyUsage"
        value={formData.propertyUsage || formData.PropertyUsage || ""}
        onChange={handleChange}
      />
      <datalist id="PropertyUsageList">
        <option value="Residential">Residential</option>
        <option value="Shop">Shop</option>
        <option value="Gowdown">Gowdown</option>
        <option value="Office">Office</option>
        <option value="Industrial">Industrial</option>
        <option value="Plot">Plot</option>
        <option value="Commercial">Commercial</option>
      </datalist>
    </div>
      </>
    )}

    {/* PAGE 3: Boundaries */}
    {currentPage === 3 && (
      <>
<div>
  <label>FOUR BOUNDARY</label>
</div>

<div>
  <label>North</label>
</div>
<div>
  <label htmlFor="northSiteVisit">As per site visit</label>
  <input
    type="text"
    name="northSiteVisit"
    id="northSiteVisit"
    placeholder=""
    className={styles.input}
    value={formData.northSiteVisit || formData.NorthSiteVisit || ""}
    onChange={handleChange}
  />
</div>
<div>
  <label htmlFor="northBoundaryCert">As per Four Boundary Certificate</label>
  <input
    type="text"
    name="northBoundaryCert"
    id="northBoundaryCert"
    placeholder=""
    className={styles.input}
    value={formData.northBoundaryCert || formData.NorthBoundaryCert || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label>South</label>
</div>
<div>
  <label htmlFor="southSiteVisit">As per site visit</label>
  <input
    type="text"
    name="southSiteVisit"
    id="southSiteVisit"
    placeholder=""
    className={styles.input}
    value={formData.southSiteVisit || formData.SouthSiteVisit || ""}
    onChange={handleChange}
  />
</div>
<div>
  <label htmlFor="southBoundaryCert">As per Four Boundary Certificate</label>
  <input
    type="text"
    name="southBoundaryCert"
    id="southBoundaryCert"
    placeholder=""
    className={styles.input}
    value={formData.southBoundaryCert || formData.SouthBoundaryCert || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label>East</label>
</div>
<div>
  <label htmlFor="eastSiteVisit">As per site visit</label>
  <input
    type="text"
    name="eastSiteVisit"
    id="eastSiteVisit"
    placeholder=""
    className={styles.input}
    value={formData.eastSiteVisit || formData.EastSiteVisit || ""}
    onChange={handleChange}
  />
</div>
<div>
  <label htmlFor="eastBoundaryCert">As per Four Boundary Certificate</label>
  <input
    type="text"
    name="eastBoundaryCert"
    id="eastBoundaryCert"
    placeholder=""
    className={styles.input}
    value={formData.eastBoundaryCert || formData.EastBoundaryCert || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label>West</label>
</div>
<div>
  <label htmlFor="westSiteVisit">As per site visit</label>
  <input
    type="text"
    name="westSiteVisit"
    id="westSiteVisit"
    placeholder=""
    className={styles.input}
    value={formData.westSiteVisit || formData.WestSiteVisit || ""}
    onChange={handleChange}
  />
</div>
<div>
  <label htmlFor="westBoundaryCert">As per Four Boundary Certificate</label>
  <input
    type="text"
    name="westBoundaryCert"
    id="westBoundaryCert"
    placeholder=""
    className={styles.input}
    value={formData.westBoundaryCert || formData.WestBoundaryCert || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="BoundariesMatching">Boundaries Matching :</label>
  <input
    list="Boundaries Matching"
    type="text"
    name="BoundariesMatching"
    id="BoundariesMatching"
    value={formData.boundariesMatching || formData.BoundariesMatching || ""}
    onChange={handleChange}
  />
  <datalist id="Boundaries Matching">
    <option value="Yes"></option>
    <option value="No"></option>
  </datalist>
</div>

<div>
  <label htmlFor="PropertyDemarcatedSeparatly">Plot demarcated at site:</label>
  <input
    list="PropertyDemarcatedSeparatlyList"
    name="PropertyDemarcatedSeparatly"
    id="PropertyDemarcatedSeparatly"
    value={formData.propertyDemarcatedSeparatly || formData.PropertyDemarcatedSeparatly || ""}
    onChange={handleChange}
  />
  <datalist id="PropertyDemarcatedSeparatlyList">
    <option value="Yes">Yes</option>
    <option value="No">No</option>
  </datalist>
</div>
      </>
    )}

    {/* PAGE 4: Area & Accommodation */}
    {currentPage === 4 && (
      <>
<div>
  <lable>Structural details</lable>
</div>

<div>
  <label htmlFor="TypeOfStructure">Type of Structure :</label>
  <input
    list="Type of Structure"
    name="TypeOfStructure"
    id="TypeOfStructure"
    value={formData.typeOfStructure || formData.TypeOfStructure || ""}
    onChange={handleChange}
  />
  <datalist id="Type of Structure">
    <option value="RCC"></option>
    <option value="Load Bearing"></option>
    <option value="Steel Structure with bricks wall And AC Sheet roofing"></option>
  </datalist>
</div>

<div>
  <label htmlFor="NoOfFloors">No. of floors as per site and as per Plan :</label>
  <input
    list="NoOfFloors"
    name="NoOfFloors"
    id="NoOfFloors"
    value={formData.noOfFloors || formData.NoOfFloors || ""}
    onChange={handleChange}
  />
  <datalist id="NoOfFloors">
    <option value="Ground + one">Ground + one</option>
    <option value="Ground + two">Ground + two</option>
    <option value="Ground + Three">Ground + Three</option>
  </datalist>
</div>

<div>
  <label htmlFor="noOfWings">No. of wings :</label>
  <input
    type="text"
    name="noOfWings"
    id="noOfWings"
    value={formData.noOfWings || formData.NoOfWings || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="noOfFlatsPerFloor">No. of flats on each floor & Position of Unit :</label>
  <input
    type="number"
    name="noOfFlatsPerFloor"
    id="noOfFlatsPerFloor"
    value={formData.noOfFlatsPerFloor || formData.NoOfFlatsPerFloor || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="noOfLiftsInBuilding">No. of lifts in Building </label>
  <input
    type="number"
    name="noOfLiftsInBuilding"
    id="noOfLiftsInBuilding"
    value={formData.noOfLiftsInBuilding || formData.NoOfLiftsInBuilding || ""}
    onChange={handleChange}
  />
</div>

<div>
  <lable>Area details for Land & Building (Min. Area to be consider for Valuation )</lable>
</div>

<div>
  <label htmlFor="landAreaBuaApprovedPlan">Land Area & BUA as per Approved Plan (Sq. Ft.)</label>
  <input
    type="text"
    name="landAreaBuaApprovedPlan"
    id="landAreaBuaApprovedPlan"
    value={formData.landAreaBuaApprovedPlan || formData.LandAreaBuaApprovedPlan || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="landAreaBuaDocument">Land Area & BUA as per Document. (Sq. Ft.)</label>
  <input
    type="text"
    name="landAreaBuaDocument"
    id="landAreaBuaDocument"
    value={formData.landAreaBuaDocument || formData.LandAreaBuaDocument || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="landAreaBuaSiteMeasurement">Land Area & BUA as per Site Measurement (Sq. Ft.)</label>
  <input
    type="text"
    name="landAreaBuaSiteMeasurement"
    id="landAreaBuaSiteMeasurement"
    value={formData.landAreaBuaSiteMeasurement || formData.LandAreaBuaSiteMeasurement || ""}
    onChange={handleChange}
  />
</div>

    <div>
      <label htmlFor="areaConsideredForValuation">Area Considered for Valuation (Sq. Ft.) based on ---- </label>
      <input
        type="text"
        name="areaConsideredForValuation"
        id="areaConsideredForValuation"
        value={formData.areaConsideredForValuation || formData.AreaConsideredForValuation || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="Streetonwhichpropertyislocated">Deviation from sanction plan/building byelaws (if any) :</label>
      <input
        type="text"
        name="Streetonwhichpropertyislocated"
        id="Streetonwhichpropertyislocated"
        value={formData.streetonwhichpropertyislocated || formData.Streetonwhichpropertyislocated || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="AnyRiskOfDemolition">Any risk of Demolition :</label>
      <input
        list="Any risk of Demolition"
        name="AnyRiskOfDemolition"
        id="AnyRiskOfDemolition"
        value={formData.anyRiskOfDemolition || formData.AnyRiskOfDemolition || ""}
        onChange={handleChange}
      />
      <datalist id="Any risk of Demolition">
        <option value="Low"></option>
        <option value="High"></option>
      </datalist>
    </div>
      </>
    )}

    {/* PAGE 5: Building Approvals */}
    {currentPage === 5 && (
      <>
    <div>
      <lable>Documents details (Complete Details is to be mentioned)</lable>
    </div>

    <div>
      <label htmlFor="PropertyOwner">
        Sale Deed or Agreement for Sale or any other, Etc. ( Input the details such as Agreement between, Dated, Regd. No., Sro No., Agreement Amount ) :
      </label>
      <input
        type="text"
        name="PropertyOwner"
        id="PropertyOwner"
        value={formData.propertyOwner || formData.PropertyOwner || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="CommencementCertificate">
        Construction Permission (with Authority name & Sanction No.):
      </label>
      <input
        type="text"
        name="CommencementCertificate"
        id="CommencementCertificate"
        value={formData.commencementCertificate || formData.CommencementCertificate || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="CompletionCertificate">
        Completion Certificate (with Authority name & Sanction No.):
      </label>
      <input
        type="text"
        name="CompletionCertificate"
        id="CompletionCertificate"
        value={formData.completionCertificate || formData.CompletionCertificate || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="BuildingSanctionApprovedPlanDetails">
        Approved Building Plan ( with Sanction No & Date ) :
      </label>
      <input
        type="text"
        name="BuildingSanctionApprovedPlanDetails"
        id="BuildingSanctionApprovedPlanDetails"
        value={formData.buildingSanctionApprovedPlanDetails || formData.BuildingSanctionApprovedPlanDetails || ""}
        onChange={handleChange}
      />
    </div>
<div>
  <label htmlFor="statusHolding">Land freehold or leasehold :</label>
  <input
    list="Status Holding"
    name="statusHolding"
    id="statusHolding"
    value={formData.statusHolding || formData.StatusHolding || ""}
    onChange={handleChange}
  />
  <datalist id="Status Holding">
    <option value="Free Hold"></option>
    <option value="Lease Holding"></option>
  </datalist>
</div>

<div>
  <label htmlFor="OtherDocuments">Other Documents :</label>
  <input
    type="text"
    name="OtherDocuments"
    id="OtherDocuments"
    value={formData.otherDocuments || formData.OtherDocuments || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label>RERA </label>
</div>

<div>
  <label htmlFor="subLocality">Applicable / Not Applicable:</label>
  <input
    list="Sub-Locality"
    name="subLocality"
    id="subLocality"
    value={formData.subLocality || formData.SubLocality || ""}
    onChange={handleChange}
  />
  <datalist id="Sub-Locality">
    <option value="Applicable"></option>
    <option value="Not Applicable"></option>
  </datalist>
</div>

<div>
  <label htmlFor="regNo">REG No :</label>
  <input
    type="text"
    name="regNo"
    id="regNo"
    value={formData.regNo || formData.RegNo || ""}
    onChange={handleChange}
  />
</div>
      </>
    )}

    {/* PAGE 6: Property Valuation */}
    {currentPage === 6 && (
      <>

<div>
  <label htmlFor="readyReckonerRate">Ready Reckoner Rate:</label>
  <input
    type="text"
    name="readyReckonerRate"
    id="readyReckonerRate"
    value={formData.readyReckonerRate || formData.ReadyReckonerRate || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="RateRangeofinthelocality(RSpersq.ft.)">
    Market rates (Range) of properties in the vicinity and surrounding area :
  </label>
  <input
    type="text"
    name="RateRangeofinthelocality(RSpersq.ft.)"
    id="RateRangeofinthelocality(RSpersq.ft.)"
    value={
      formData["RateRangeofinthelocality(RSpersq.ft.)"] ||
      formData.rateRangeofinthelocality ||
      formData.RateRangeofinthelocality ||
      ""
    }
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="inquiriesMadeFrom">Inquiries made from </label>
  <input
    type="text"
    name="inquiriesMadeFrom"
    id="inquiriesMadeFrom"
    value={formData.inquiriesMadeFrom || formData.InquiriesMadeFrom || ""}
    onChange={handleChange}
  />
</div>

    <div>
      <lable>Land area (Sq. Ft.)</lable>
      <input
        type="text"
        name="LandAreaSqFt"
        value={formData.landAreaSqFt || formData.LandAreaSqFt || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Rate adopted / (Sq. Ft.)</lable>
      <input
        type="text"
        name="RateAdoptedSqFt"
        value={formData.rateAdoptedSqFt || formData.RateAdoptedSqFt || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Land Value(RS)</lable>
      <input
        type="text"
        name="LandValue"
        value={formData.landValue || formData.LandValue || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
        readOnly
        style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
      />
    </div>
    <div>
      <lable>Remark (If any)</lable>
      <input
        type="text"
        name="landRemark"
        value={formData.landRemark || formData.LandRemark || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>BASEMENT</lable>
    </div>
    <div>
      <lable> Basement Built up area (Sq. Ft.)</lable>
      <input
        type="text"
        name="BuiltUpArea_BASEMENT"
        value={formData.builtUpArea_BASEMENT || formData.BuiltUpArea_BASEMENT || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable> Basement Rate adopted / (Sq. Ft.)</lable>
      <input
        type="text"
        name="RateAdopted_BASEMENT"
        value={formData.rateAdopted_BASEMENT || formData.RateAdopted_BASEMENT || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Stage of Construction Basement</lable>
      <input
        type="text"
        name="StageOfConstruction_BASEMENT"
        value={formData.stageOfConstruction_BASEMENT || formData.StageOfConstruction_BASEMENT || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Building value</lable>
      <input
        type="text"
        name="BuildingValue_BASEMENT"
        value={formData.buildingValue_BASEMENT || formData.BuildingValue_BASEMENT || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
        readOnly
        style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
      />
    </div>

    <div>
      <lable>Ground Floor</lable>
    </div>
    <div>
      <lable> Ground Floor Built up area (Sq. Ft.)</lable>
      <input
        type="text"
        name="BuiltUpArea_GF"
        value={formData.builtUpArea_GF || formData.BuiltUpArea_GF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable> Ground Floor Rate adopted / (Sq. Ft.)</lable>
      <input
        type="text"
        name="RateAdopted_GF"
        value={formData.rateAdopted_GF || formData.RateAdopted_GF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Stage of Construction Ground Floor</lable>
      <input
        type="text"
        name="StageOfConstruction_GF"
        value={formData.stageOfConstruction_GF || formData.StageOfConstruction_GF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Building value</lable>
      <input
        type="text"
        name="BuildingValue_GF"
        value={formData.buildingValue_GF || formData.BuildingValue_GF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
        readOnly
        style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
      />
    </div>

    <div>
      <lable>First Floor</lable>
    </div>
    <div>
      <lable> First Floor Built up area (Sq. Ft.)</lable>
      <input
        type="text"
        name="BuiltUpArea_FF"
        value={formData.builtUpArea_FF || formData.BuiltUpArea_FF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable> First Floor Rate adopted / (Sq. Ft.)</lable>
      <input
        type="text"
        name="RateAdopted_FF"
        value={formData.rateAdopted_FF || formData.RateAdopted_FF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Stage of Construction First Floor</lable>
      <input
        type="text"
        name="StageOfConstruction_FF"
        value={formData.stageOfConstruction_FF || formData.StageOfConstruction_FF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Building value</lable>
      <input
        type="text"
        name="BuildingValue_FF"
        value={formData.buildingValue_FF || formData.BuildingValue_FF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
        readOnly
        style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
      />
    </div>

    <div>
      <lable>Second Floor </lable>
    </div>
    <div>
      <lable> Second FloorBuilt up area (Sq. Ft.)</lable>
      <input
        type="text"
        name="BuiltUpArea_SF"
        value={formData.builtUpArea_SF || formData.BuiltUpArea_SF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable> Second Floor Rate adopted / (Sq. Ft.)</lable>
      <input
        type="text"
        name="RateAdopted_SF"
        value={formData.rateAdopted_SF || formData.RateAdopted_SF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Stage of Construction Second Floor</lable>
      <input
        type="text"
        name="StageOfConstruction_SF"
        value={formData.stageOfConstruction_SF || formData.StageOfConstruction_SF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Building value</lable>
      <input
        type="text"
        name="BuildingValue_SF"
        value={formData.buildingValue_SF || formData.BuildingValue_SF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
        readOnly
        style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
      />
    </div>

    <div>
      <lable>Third Floor</lable>
    </div>
    <div>
      <lable> Third Floor Built up area (Sq. Ft.)</lable>
      <input
        type="text"
        name="BuiltUpArea_TF"
        value={formData.builtUpArea_TF || formData.BuiltUpArea_TF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable> Third Floor Rate adopted / (Sq. Ft.)</lable>
      <input
        type="text"
        name="RateAdopted_TF"
        value={formData.rateAdopted_TF || formData.RateAdopted_TF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Stage of Construction Third Floor</lable>
      <input
        type="text"
        name="StageOfConstruction_TF"
        value={formData.stageOfConstruction_TF || formData.StageOfConstruction_TF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
      />
    </div>
    <div>
      <lable>Building value</lable>
      <input
        type="text"
        name="BuildingValue_TF"
        value={formData.buildingValue_TF || formData.BuildingValue_TF || ""}
        onChange={handleChange}
        placeholder=""
        className={styles.input}
        readOnly
        style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
      />
    </div>

<div>
  <lable>Total</lable>
  <input
    type="text"
    name="BuildingValueTotal"
    value={formData.buildingValueTotal || formData.BuildingValueTotal || ""}
    onChange={handleChange}
    placeholder=""
    className={styles.input}
    readOnly
    style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
  />
</div>

<div>
  <label htmlFor="TotalFairMarketValuePresent">
    Fair Market Value of the Property as on Present Stage of Construction (1+2) :
  </label>
  <input
    type="text"
    name="TotalFairMarketValuePresent"
    id="TotalFairMarketValuePresent"
    value={formData.totalFairMarketValuePresent || formData.TotalFairMarketValuePresent || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="totalValueBuildingCompleted">
    Total value of Building after 100% Completed. :
  </label>
  <input
    type="text"
    name="totalValueBuildingCompleted"
    id="totalValueBuildingCompleted"
    value={formData.totalValueBuildingCompleted || formData.TotalValueBuildingCompleted || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="TotalFairMarketValue">
    Fair Market Value of the Property after 100% Completed (1+4)
  </label>
  <input
    type="text"
    name="TotalFairMarketValue"
    id="TotalFairMarketValue"
    value={formData.totalFairMarketValue || formData.TotalFairMarketValue || ""}
    onChange={handleChange}
    readOnly
    style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
  />
</div>

<div>
  <label htmlFor="constructionEstimateByCustomer">
    Construction estimate given by the customer :
  </label>
  <input
    type="text"
    name="constructionEstimateByCustomer"
    id="constructionEstimateByCustomer"
    value={
      formData.constructionEstimateByCustomer || formData.ConstructionEstimateByCustomer || ""
    }
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="justifiedValueOfBuilding">Justified Value of the Building :</label>
  <input
    type="text"
    name="justifiedValueOfBuilding"
    id="justifiedValueOfBuilding"
    value={formData.justifiedValueOfBuilding || formData.JustifiedValueOfBuilding || ""}
    onChange={handleChange}
  />
</div>
      </>
    )}

    {/* PAGE 7: Flat/Shop Valuation */}
    {currentPage === 7 && (
      <>
    <div>
      <lable>Area details for flat/shop/office/floor (Min. Area to be consider for Valuation )</lable>
    </div>

    <div>
      <label htmlFor="areaAsPerApprovedPlan">Area as per Approved Plan (Carpet) (Sq. Ft.):</label>
      <input
        type="text"
        name="areaAsPerApprovedPlan"
        id="areaAsPerApprovedPlan"
        value={formData.areaAsPerApprovedPlan || formData.AreaAsPerApprovedPlan || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="areaAsPerSiteMeasurement">Area as per Site Measurement (Carpet) (Sq. Ft.):</label>
      <input
        type="text"
        name="areaAsPerSiteMeasurement"
        id="areaAsPerSiteMeasurement"
        value={formData.areaAsPerSiteMeasurement || formData.AreaAsPerSiteMeasurement || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="areaAsPerDocument">Area as per Document (Capert/BUA/SBUA) (Sq. Ft.)</label>
      <input
        type="text"
        name="areaAsPerDocument"
        id="areaAsPerDocument"
        value={formData.areaAsPerDocument || formData.AreaAsPerDocument || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="superBuiltUpArea">
        Super Built up Area (Sq. Ft.) based on ----(Derive the calculation)
      </label>
      <input
        type="text"
        name="superBuiltUpArea"
        id="superBuiltUpArea"
        value={formData.superBuiltUpArea || formData.SuperBuiltUpArea || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="deviationFromSanctionPlan">
        Deviation from sanction plan/building byelaws (if any)
      </label>
      <input
        type="text"
        name="deviationFromSanctionPlan"
        id="deviationFromSanctionPlan"
        value={formData.deviationFromSanctionPlan || formData.DeviationFromSanctionPlan || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="DegreeOfRiskAssociated">
        Risk of demolition (valuers views)(Nill, Low/High/Medium):
      </label>
      <input
        list="Degree of Risk Associated"
        name="DegreeOfRiskAssociated"
        id="DegreeOfRiskAssociated"
        value={formData.degreeOfRiskAssociated || formData.DegreeOfRiskAssociated || ""}
        onChange={handleChange}
      />
      <datalist id="Degree of Risk Associated">
        <option value="Nill"></option>
        <option value="Low"></option>
        <option value="High"></option>
        <option value="Medium"></option>
      </datalist>
    </div>

    <div>
      <lable>Valuation - By Sales Comparison Approach</lable>
    </div>

<div>
  <lable>Super Built-Up Area (Sq. Ft.)</lable>
  <input
    type="text"
    name="salesSuperBuiltUpArea"
    value={formData.salesSuperBuiltUpArea || formData.SalesSuperBuiltUpArea || ""}
    onChange={handleChange}
    placeholder=""
    className={styles.input}
  />
</div>
<div>
  <lable>Rate adopted</lable>
  <input
    type="text"
    name="salesRateAdopted"
    value={formData.salesRateAdopted || formData.SalesRateAdopted || ""}
    onChange={handleChange}
    placeholder=""
    className={styles.input}
  />
</div>
<div>
  <lable>Other Amenities</lable>
  <input
    type="text"
    name="salesOtherAmenities"
    value={formData.salesOtherAmenities || formData.SalesOtherAmenities || ""}
    onChange={handleChange}
    placeholder=""
    className={styles.input}
  />
</div>
<div>
  <lable>Present Market value</lable>
  <input
    type="text"
    name="salesPresentMarketValue"
    value={formData.salesPresentMarketValue || formData.SalesPresentMarketValue || ""}
    onChange={handleChange}
    placeholder=""
    className={styles.input}
  />
</div>

<div>
  <label htmlFor="fairMarketValueAfterCompletion">
    Fair Market Value of the property after 100% Completed :
  </label>
  <input
    type="text"
    name="fairMarketValueAfterCompletion"
    id="fairMarketValueAfterCompletion"
    value={
      formData.fairMarketValueAfterCompletion || formData.FairMarketValueAfterCompletion || ""
    }
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="constructionStageUnnatti">Stage of Construction :</label>
  <input
    type="text"
    name="constructionStageUnnatti"
    id="constructionStageUnnatti"
    value={formData.constructionStageUnnatti || formData.ConstructionStageUnnatti || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="TotalRealizableValuePresents">
    Fair Market Value of the Property as on Present Stage of Construction. :
  </label>
  <input
    type="text"
    name="TotalRealizableValuePresents"
    id="TotalRealizableValuePresents"
    value={formData.totalRealizableValuePresents || formData.TotalRealizableValuePresents || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="forcedSaleValue90AfterCompletion">
    Forced Sale Value ( 90% ) on Present Fair Market Value :
  </label>
  <input
    type="text"
    name="forcedSaleValue90AfterCompletion"
    id="forcedSaleValue90AfterCompletion"
    value={
      formData.forcedSaleValue90AfterCompletion || formData.ForcedSaleValue90AfterCompletion || ""
    }
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="TotalForcedDistressedValueSales">
    Forced/Distress sale value (80%) on Present Fair Market Value. :
  </label>
  <input
    type="text"
    name="TotalForcedDistressedValueSales"
    id="TotalForcedDistressedValueSales"
    value={
      formData.totalForcedDistressedValueSales || formData.TotalForcedDistressedValueSales || ""
    }
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="replacementValueInsurance">Replacement value for insurance purposes :</label>
  <input
    type="text"
    name="replacementValueInsurance"
    id="replacementValueInsurance"
    value={formData.replacementValueInsurance || formData.ReplacementValueInsurance || ""}
    onChange={handleChange}
  />
</div>
      </>
    )}

    {/* PAGE 8: Stage of Construction */}
    {currentPage === 8 && (
      <>
    <div>
      <lable>Stage of Construction (For Details Please refer Schedule I - only for under construction Properties)</lable>
    </div>

    <div>
      <label htmlFor="PercentageCompletion">% Completion :</label>
      <input
        type="text"
        name="PercentageCompletion"
        id="PercentageCompletion"
        value={formData.percentageCompletion || formData.PercentageCompletion || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="stageOfConstructionUnnatti">Recommended Construction Value :</label>
      <input
        type="text"
        name="stageOfConstructionUnnatti"
        id="stageOfConstructionUnnatti"
        value={formData.stageOfConstructionUnnatti || formData.StageOfConstructionUnnatti || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="PresentAge">Present Age of the property in yrs :</label>
      <input
        type="number"
        name="PresentAge"
        id="PresentAge"
        value={formData.presentAge || formData.PresentAge || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="FuturePhysicalLife">Future life of the property :</label>
      <input
        type="number"
        name="FuturePhysicalLife"
        id="FuturePhysicalLife"
        value={formData.futurePhysicalLife || formData.FuturePhysicalLife || ""}
        onChange={handleChange}
      />
    </div>

    <div>
      <label htmlFor="ExternalFinishing">Quality of construction :</label>
      <input
        list="ExternalFinishingList"
        name="ExternalFinishing"
        id="ExternalFinishing"
        value={formData.externalFinishing || formData.ExternalFinishing || ""}
        onChange={handleChange}
      />
      <datalist id="ExternalFinishingList">
        <option value="Average">Average</option>
        <option value="Fair">Fair</option>
        <option value="Good">Good</option>
        <option value="Very Good">Very Good</option>
        <option value="Under-Construction">Under-Construction</option>
      </datalist>
    </div>
      </>
    )}

    {/* PAGE 9: Guideline & Distress Value */}
    {currentPage === 9 && (
      <>
<div>
  <label htmlFor="TotalRealizableValuePresent">
    Forced Sale Value ( 90% ) on Present Fair Market Value :
  </label>
  <input
    type="text"
    name="TotalRealizableValuePresent"
    id="TotalRealizableValuePresent"
    value={formData.totalRealizableValuePresent || formData.TotalRealizableValuePresent || ""}
    onChange={handleChange}
    readOnly
    style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
  />
</div>

<div>
  <label htmlFor="TotalForcedDistressedValuePresents">
    Forced/Distress sale value (80%) on Present Fair Market Value. :
  </label>
  <input
    type="text"
    name="TotalForcedDistressedValuePresents"
    id="TotalForcedDistressedValuePresents"
    value={
      formData.totalForcedDistressedValuePresents ||
      formData.TotalForcedDistressedValuePresents ||
      ""
    }
    onChange={handleChange}
    readOnly
    style={{ backgroundColor: "#f0f0f0", cursor: "not-allowed" }}
  />
</div>
      </>
    )}

    {/* PAGE 10: Remarks/Observations */}
    {currentPage === 10 && (
      <>
<div>
  <label htmlFor="observationIfAny">Observation (if any) :</label>
  <input
    type="text"
    name="observationIfAny"
    id="observationIfAny"
    value={formData.observationIfAny || formData.ObservationIfAny || ""}
    onChange={handleChange}
  />
</div>

    <div>
      <label>Remarks/Observation :</label>
    </div>

    {[1, 2, 3, 4, 5].map((n) => (
      <div key={n}>
        <label htmlFor={`Remark${n}`}>Remark {n} :</label>
        <input
          type="text"
          id={`Remark${n}`}
          name={`remark${n}`}
          list={`Remark${n}List`}
          value={formData[`remark${n}`] || formData[`Remark${n}`] || ""}
          onChange={handleChange}
        />
        <datalist id={`Remark${n}List`}>
          <option value="" />
          <option value="Address - " />
          <option value="Area " />
          <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II, Commencement Certificate, Approved Drawing plan" />
          <option value="Unit number, Name plate and society board is not displayed on site. Property is identified  through Person met at the site" />
        </datalist>
      </div>
    ))}

<div>
  <lable>MARKETABILITY : </lable>
</div>

<div>
  <label htmlFor="AdoptedRate">For sale (Mention the period) :</label>
  <input
    type="text"
    name="AdoptedRate"
    id="AdoptedRate"
    value={formData.adoptedRate || formData.AdoptedRate || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="estimatedRentalIncome">For lease – estimated rental Income :</label>
  <input
    type="text"
    name="estimatedRentalIncome"
    id="estimatedRentalIncome"
    value={formData.estimatedRentalIncome || formData.EstimatedRentalIncome || ""}
    onChange={handleChange}
  />
</div>
      </>
    )}

    {/* PAGE 11: Declaration */}
    {currentPage === 11 && (
      <>
<div>
  <lable>Declaration</lable>
</div>

<div>
  <lable>(1)</lable>
  <p>
    Property was Inspected by our Engineer{" "}
    <input
      type="text"
      name="engineerName"
      placeholder=""
      className={styles.input}
      value={formData.engineerName || formData.EngineerName || ""}
      onChange={handleChange}
    />{" "}
    , who has personally inspected the property on{" "}
    <input
      type="text"
      name="inspectionDate"
      placeholder=""
      className={styles.input}
      value={formData.inspectionDate || formData.InspectionDate || ""}
      onChange={handleChange}
    />
  </p>
</div>

<div>
  <lable>(2)</lable>
  <p>I have no direct or indirect interest in the property valued.</p>
</div>

<div>
  <lable>(3)</lable>
  <p>Information furnished in the report is true and correct to the best of my knowledge and belief.</p>
</div>

<div>
  <lable>(4)</lable>
  <p>Documents to be verified at your end to ascertain the right title & areas. </p>
</div>

<div>
  <lable>(5)</lable>
  <p>
    Fair market value indicated in the report is an opinion of the value prevailing on the date of the said report and is based on market feedback on values of similar properties. Client is free to obtain other independent opinions on the same. Fair, market value of such properties/localities may increase or decrease, depending on the future market conditions & scenarios. This report does not certify or confirm any ownership or title of the property that has been value
  </p>
</div>

<div>
  <lable>(6)</lable>
  <p>Validity of this report is for 45 days from date.</p>
</div>

<div>
  <lable>(7)</lable>
  <p>Area considered for valuation are as per Norms & ByLaws.</p>
</div>

<div>
  <label htmlFor="unnattiPlace">Place :</label>
  <input
    type="text"
    name="unnattiPlace"
    id="unnattiPlace"
    value={formData.unnattiPlace || formData.UnnattiPlace || ""}
    onChange={handleChange}
    style={{ width: "100%" }}
  />
</div>

<div>
  <label htmlFor="unnattiDate">Date ::</label>
  <input
    type="text"
    name="unnattiDate"
    id="unnattiDate"
    value={formData.unnattiDate || formData.UnnattiDate || ""}
    onChange={handleChange}
    style={{ width: "100%" }}
  />
</div>

<div>
  <lable style={{ margin: 0 }}>VASTUVISHWA</lable>
</div>

<div>
  <label htmlFor="listOfPhotographs">List of Photographs:</label>
  <input
    type="text"
    name="listOfPhotographs"
    id="listOfPhotographs"
    value={formData.listOfPhotographs || formData.ListOfPhotographs || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="unnattiApplicantsName">Name of current applicant :</label>
  <input
    type="text"
    name="applicantsName"
    id="unnattiApplicantsName"
    value={formData.applicantsName || formData.ApplicantsName || ""}
    onChange={handleChange}
  />
</div>

<div>
  <label htmlFor="unnattiAddressAsPerActualSite">Property address (on inspection) with Pin code :</label>
  <input
    type="text"
    name="addressAsPerActualSite"
    id="unnattiAddressAsPerActualSite"
    value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ""}
    onChange={handleChange}
  />
</div>
      </>
    )}

{/* PAGE 12: Photo Uploads */}
{currentPage === 12 && (
  <>
    <lable>Satellite Map :</lable>
    <label htmlFor="satelliteMap">Upload photo satelite map</label>
    <br />
    <input
      type="file"
      id="satelliteMap"
      className={styles.fileInput}
      name="satelliteMap"
      accept="image/*"
      onChange={(e) => handleImageChange("satelliteMap", e)}
    />
    {(formData.satelliteMap || formData.SatelliteMap) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.satelliteMap || formData.SatelliteMap}
          alt="Satellite Map Preview"
          className={styles.previewImage}
        />
      </div>
    )}

    <lable>PHOTOGRAPHS OF PROPERTY</lable>
    <label htmlFor="hall">Upload photo Hall</label>
    <br />
    <input
      type="file"
      id="hall"
      className={styles.fileInput}
      name="hall"
      accept="image/*"
      onChange={(e) => handleImageChange("hall", e)}
    />
    {(formData.hall || formData.Hall) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.hall || formData.Hall}
          alt="Hall Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />

    <label htmlFor="kitchen">Upload photo Kichen :</label>
    <br />
    <input
      type="file"
      id="kitchen"
      className={styles.fileInput}
      name="kitchen"
      accept="image/*"
      onChange={(e) => handleImageChange("kitchen", e)}
    />
    {(formData.kitchen || formData.Kitchen) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.kitchen || formData.Kitchen}
          alt="Kitchen Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />

    <label htmlFor="bedroom">Upload photo Bedroom :</label>
    <br />
    <input
      type="file"
      id="bedroom"
      className={styles.fileInput}
      name="bedroom"
      accept="image/*"
      onChange={(e) => handleImageChange("bedroom", e)}
    />
    {(formData.bedroom || formData.Bedroom) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.bedroom || formData.Bedroom}
          alt="Bedroom Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />

    <label htmlFor="otherRoom">Upload photo other room :</label>
    <br />
    <input
      type="file"
      id="otherRoom"
      className={styles.fileInput}
      name="otherRoom"
      accept="image/*"
      onChange={(e) => handleImageChange("otherRoom", e)}
    />
    {(formData.otherRoom || formData.OtherRoom) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.otherRoom || formData.OtherRoom}
          alt="Other Room Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />

    <label htmlFor="otherPhoto">Upload photo other photo :</label>
    <br />
    <input
      type="file"
      id="otherPhoto"
      className={styles.fileInput}
      name="otherPhoto"
      accept="image/*"
      onChange={(e) => handleImageChange("otherPhoto", e)}
    />
    {(formData.otherPhoto || formData.OtherPhoto) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.otherPhoto || formData.OtherPhoto}
          alt="Other Photo Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />

    <label htmlFor="externalPhoto">Upload photo external photo :</label>
    <br />
    <input
      type="file"
      id="externalPhoto"
      className={styles.fileInput}
      name="externalPhoto"
      accept="image/*"
      onChange={(e) => handleImageChange("externalPhoto", e)}
    />
    {(formData.externalPhoto || formData.ExternalPhoto) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.externalPhoto || formData.ExternalPhoto}
          alt="External Photo Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />

    <label htmlFor="frontSite">Upload photo front site :</label>
    <br />
    <input
      type="file"
      id="frontSite"
      className={styles.fileInput}
      name="frontSite"
      accept="image/*"
      onChange={(e) => handleImageChange("frontSite", e)}
    />
    {(formData.frontSite || formData.FrontSite) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.frontSite || formData.FrontSite}
          alt="Front Site Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />

    <label htmlFor="roadSite">Upload photo road site :</label>
    <br />
    <input
      type="file"
      id="roadSite"
      className={styles.fileInput}
      name="roadSite"
      accept="image/*"
      onChange={(e) => handleImageChange("roadSite", e)}
    />
    {(formData.roadSite || formData.RoadSite) && (
      <div className={styles.imagePreview}>
        <img
          src={formData.roadSite || formData.RoadSite}
          alt="Road Site Preview"
          className={styles.previewImage}
        />
      </div>
    )}
    <br />
<label htmlFor="selfieWithProperty">Upload photo selfie with property :</label>
<br />
<input
  type="file"
  id="selfieWithProperty"
  name="selfieWithProperty"
  accept="image/*"
  className={styles.fileInput}
  onChange={(e) => handleImageChange("selfieWithProperty", e)}
/>
{(formData.selfieWithProperty || formData.SelfieWithProperty) && (
  <div className={styles.imagePreview}>
    <img
      src={formData.selfieWithProperty || formData.SelfieWithProperty}
      alt="Selfie with Property Preview"
      className={styles.previewImage}
    />
  </div>
)}
<br />

<label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label>
<br />
<input
  type="file"
  id="selfieWithPerson"
  className={styles.fileInput}
  name="selfieWithPerson"
  accept="image/*"
  onChange={(e) => handleImageChange("selfieWithPerson", e)}
/>
{(formData.selfieWithPerson || formData.SelfieWithPerson) && (
  <div className={styles.imagePreview}>
    <img
      src={formData.selfieWithPerson || formData.SelfieWithPerson}
      alt="Selfie with Person Preview"
      className={styles.previewImage}
    />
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
);
}


