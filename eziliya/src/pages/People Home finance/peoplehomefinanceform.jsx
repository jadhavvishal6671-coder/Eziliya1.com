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

export default function PeopleHomeFinanceForm() {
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
        { page: 3, title: 'Boundaries & Dimensions', section: 'boundaries' },
        { page: 4, title: 'Area & Accommodation', section: 'area' },
        { page: 5, title: 'Building Approvals', section: 'approvals' },
        { page: 6, title: 'Property Valuation', section: 'valuation' },
        { page: 7, title: 'NDMA Parameters', section: 'ndma' },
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

                            <div className={styles.formContainer}>
                                {/* Branch, Code & Transaction Type */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="branchNameId">Branch name :</label>
                                        <input
                                            type="text"
                                            name="branchNameId"
                                            id="branchNameId"
                                            value={formData.branchNameId || formData.BranchNameId || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="requestFrom">Code :</label>
                                        <input
                                            type="text"
                                            name="requestFrom"
                                            id="requestFrom"
                                            value={formData.requestFrom || formData.RequestFrom || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="transactionType">Transaction type :</label>
                                        <input
                                            type="text"
                                            name="transactionType"
                                            id="transactionType"
                                            value={formData.transactionType || formData.TransactionType || ''}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                {/* Valuer Name & Date of Site Visit */}
                                <div className={styles.gridRow}>
                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="nameOfvaluationAgency">Name of valuer :</label>
                                        <input
                                            list="NameOfValuationAgencyList"
                                            name="nameOfvaluationAgency"
                                            id="nameOfvaluationAgency"
                                            value={formData.nameOfvaluationAgency || formData.NameOfvaluationAgency || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="NameOfValuationAgencyList">
                                            <option value="VASTUVISHWA , PANKAJ SUDAM BAGUL" />
                                        </datalist>
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="dateOfSiteVisit">Date of Site Visit :</label>
                                        <input
                                            type="text"
                                            name="dateOfSiteVisit"
                                            id="dateOfSiteVisit"
                                            value={formData.dateOfSiteVisit || formData.DateOfSiteVisit || ''}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>


                                {/* Case Ref No & Date of Report */}
                                <div className={styles.gridRow}>
                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="proposalIdApplicationNo">Capital India Case Ref. No :</label>
                                        <input
                                            type="text"
                                            name="proposalIdApplicationNo"
                                            id="proposalIdApplicationNo"
                                            value={formData.proposalIdApplicationNo || formData.ProposalIdApplicationNo || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="dateOfReportRelease">Date of Report :</label>
                                        <input
                                            type="text"
                                            name="dateOfReportRelease"
                                            id="dateOfReportRelease"
                                            value={formData.dateOfReportRelease || formData.DateOfReportRelease || ''}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* PAGE 2: Basic Details */}
                    {currentPage === 2 && (
                        <>

                            <div className={styles.gridRow}>
                                <div className={styles.fieldGroup}>
                                    <label htmlFor="personMetAtSiteName">Contacted Person for property :</label>
                                    <input
                                        type="text"
                                        name="personMetAtSiteName"
                                        id="personMetAtSiteName"
                                        value={formData.personMetAtSiteName || formData.PersonMetAtSiteName || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="contactNoForPersonMet">Contact No for person met :</label>
                                    <input
                                        type="number"
                                        name="contactNoForPersonMet"
                                        id="contactNoForPersonMet"
                                        value={formData.contactNoForPersonMet || formData.ContactNoForPersonMet || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* Section Header */}
                            <div className={styles.sectionHeader}>
                                <lable>BASIC PROPERTY INFORMATION (Photographs as per Annexure I) :</lable>
                            </div>

                            {/* Point 1 */}
                            <div className={styles.fieldGroup}>
                                <span>1 :</span>
                                <label htmlFor="applicantsName">Applicant/s Name/s :</label>
                                <input
                                    type="text"
                                    name="applicantsName"
                                    id="applicantsName"
                                    value={formData.applicantsName || formData.ApplicantsName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 2 */}
                            <div className={styles.gridRow}>
                                <div className={styles.fieldGroup}>
                                    <span>2 :</span>
                                    <label htmlFor="typeOfProperty">Type of Property :</label>
                                    <input
                                        list="TypeOfPropertyList"
                                        name="typeOfProperty"
                                        id="typeOfProperty"
                                        value={formData.typeOfProperty || formData.TypeOfProperty || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="TypeOfPropertyList">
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

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="deliveryAgency">Society / Colony Name :</label>
                                    <input
                                        type="text"
                                        name="deliveryAgency"
                                        id="deliveryAgency"
                                        value={formData.deliveryAgency || formData.DeliveryAgency || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* Point 3 */}
                            <div className={styles.fieldGroup}>
                                <span>3 :</span>
                                <label htmlFor="currentOwnerSellerName">Property Owner Name (As per deed) :</label>
                                <input
                                    type="text"
                                    name="currentOwnerSellerName"
                                    id="currentOwnerSellerName"
                                    value={formData.currentOwnerSellerName || formData.CurrentOwnerSellerName || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 4 */}
                            <div className={styles.gridRow}>
                                <div className={styles.fieldGroup}>
                                    <span>4 :</span>
                                    <label htmlFor="typeOfPropertyDoc">Type of property (As per Doc) :</label>
                                    <input
                                        list="TypeOfPropertyDocList"
                                        name="typeOfPropertyDoc"
                                        id="typeOfPropertyDoc"
                                        value={formData.typeOfPropertyDoc || formData.TypeOfPropertyDoc || formData.typeOfProperty || formData.TypeOfProperty || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="TypeOfPropertyDocList">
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

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="PropertyUsage">Property Usage :</label>
                                    <input
                                        list="PropertyUsageList"
                                        name="PropertyUsage"
                                        id="PropertyUsage"
                                        value={formData.PropertyUsage || formData.propertyUsage || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="PropertyUsageList">
                                        <option value="Residential">Residential</option>
                                        <option value="Shop">Shop</option>
                                        <option value="Godown">Godown</option>
                                        <option value="Office">Office</option>
                                        <option value="Industrial">Industrial</option>
                                        <option value="Plot">Plot</option>
                                        <option value="Commercial">Commercial</option>
                                    </datalist>
                                </div>
                            </div>

                            {/* Point 5 */}
                            <div className={styles.gridRow}>
                                <div className={styles.fieldGroup}>
                                    <span>5 :</span>
                                    <label htmlFor="addressAsPerTRF">As per city master plan, if applicable :</label>
                                    <input
                                        type="text"
                                        name="addressAsPerTRF"
                                        id="addressAsPerTRF"
                                        value={formData.addressAsPerTRF || formData.AddressAsPerTRF || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="actualLocalityUsage">Actual locality usage :</label>
                                    <input
                                        type="text"
                                        name="actualLocalityUsage"
                                        id="actualLocalityUsage"
                                        value={formData.actualLocalityUsage || formData.ActualLocalityUsage || formData.addressAsPerTRF || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* Point 6 */}
                            <div className={styles.fieldGroup}>
                                <span>6 :</span>
                                <label htmlFor="addressAsPerActualSite">Address as per actual at site :</label>
                                <input
                                    type="text"
                                    name="addressAsPerActualSite"
                                    id="addressAsPerActualSite"
                                    value={formData.addressAsPerActualSite || formData.AddressAsPerActualSite || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.fieldGroup}>
                                <span>6 :</span>
                                <label htmlFor="addressAsPerLegalDocuments">Address as per Legal documents :</label>
                                <input
                                    type="text"
                                    name="addressAsPerLegalDocuments"
                                    id="addressAsPerLegalDocuments"
                                    value={formData.addressAsPerLegalDocuments || formData.AddressAsPerLegalDocuments || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 7 */}
                            <div className={styles.fieldGroup}>
                                <span>7 :</span>
                                <label htmlFor="valuationDoneBeforePHF">
                                    Has the valuator done valuation of this property before this? If yes, when, for whom? :
                                </label>
                                <input
                                    type="text"
                                    name="valuationDoneBeforePHF"
                                    id="valuationDoneBeforePHF"
                                    value={formData.valuationDoneBeforePHF || formData.ValuationDoneBeforePHF || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.subField}>
                                <label htmlFor="withinMunicipalLimitsPHF">
                                    Is the property within Municipal Limits / GP limit :
                                </label>
                                <input
                                    type="text"
                                    name="withinMunicipalLimitsPHF"
                                    id="withinMunicipalLimitsPHF"
                                    value={formData.withinMunicipalLimitsPHF || formData.WithinMunicipalLimitsPHF || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.subField}>
                                <label htmlFor="ClassOfLocality">Class of Locality :</label>
                                <input
                                    list="ClassOfLocalityList"
                                    name="ClassOfLocality"
                                    id="ClassOfLocality"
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
                                <label htmlFor="InfrastructureInthearea">Site is (Dev, Under Dev) :</label>
                                <input
                                    list="InfrastructureInAreaList"
                                    name="InfrastructureInArea"
                                    id="InfrastructureInthearea"
                                    value={formData.InfrastructureInArea || formData.infrastructureInArea || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="InfrastructureInAreaList">
                                    <option value="Developed" />
                                    <option value="Fair" />
                                    <option value="Good" />
                                    <option value="Very Good" />
                                    <option value="Under Developed" />
                                </datalist>
                            </div>

                            <div className={styles.subField}>
                                <label htmlFor="proximityCivicAmenities">
                                    Proximity to civic amenities / public transport :
                                </label>
                                <input
                                    type="text"
                                    name="proximityCivicAmenities"
                                    id="proximityCivicAmenities"
                                    value={formData.proximityCivicAmenities || formData.ProximityCivicAmenities || formData.DistanceFromBusStop || formData.distanceFromBusStop || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.subField}>
                                <label htmlFor="DistanceFromRailwayStation">Railway Station / Airport :</label>
                                <input
                                    type="text"
                                    name="DistanceFromRailwayStation"
                                    id="DistanceFromRailwayStation"
                                    value={formData.DistanceFromRailwayStation || formData.distanceFromRailwayStation || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.subField}>
                                <label htmlFor="DistanceFromBusStop">Distance from Bus Stop(KM) :</label>
                                <input
                                    type="text"
                                    name="DistanceFromBusStop"
                                    id="DistanceFromBusStop"
                                    value={formData.DistanceFromBusStop || formData.distanceFromBusStop || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.subField}>
                                <label htmlFor="habitationInScheme">Habitation in scheme % :</label>
                                <input
                                    type="text"
                                    name="habitationInScheme"
                                    id="habitationInScheme"
                                    value={formData.habitationInScheme || formData.HabitationInScheme || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 9 */}
                            <div className={styles.fieldGroup}>
                                <span>9 :</span>
                                <label htmlFor="NearestLandmark">Nearest Landmark :</label>
                                <input
                                    type="text"
                                    name="NearestLandmark"
                                    id="NearestLandmark"
                                    value={formData.NearestLandmark || formData.nearestLandmark || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 10 */}
                            <div className={styles.gridRow}>
                                <div className={styles.fieldGroup}>
                                    <span>10 :</span>
                                    <label htmlFor="Latitude">Latitude :</label>
                                    <input
                                        type="text"
                                        name="Latitude"
                                        id="Latitude"
                                        value={formData.Latitude || formData.latitude || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="Longitude">Longitude :</label>
                                    <input
                                        type="text"
                                        name="Longitude"
                                        id="Longitude"
                                        value={formData.Longitude || formData.longitude || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* Point 11 */}
                            <div className={styles.fieldGroup}>
                                <span>11 :</span>
                                <label htmlFor="distanceFromCityCenter">Distance from City Center :</label>
                                <input
                                    type="text"
                                    name="distanceFromCityCenter"
                                    id="distanceFromCityCenter"
                                    value={formData.distanceFromCityCenter || formData.DistanceFromCityCenter || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 12 */}
                            <div className={styles.fieldGroup}>
                                <span>12 :</span>
                                <label htmlFor="TypeOfRoad">Condition and width of approach road :</label>
                                <input
                                    list="TypeOfRoadList"
                                    name="TypeOfRoad"
                                    id="TypeOfRoad"
                                    value={formData.TypeOfRoad || formData.typeOfRoad || ''}
                                    onChange={handleChange}
                                />
                                <datalist id="TypeOfRoadList">
                                    <option value="Concrete" />
                                    <option value="Tar" />
                                    <option value="WBM" />
                                    <option value="Pandhan Road" />
                                </datalist>
                            </div>

                            {/* Section Header */}
                            <div className={styles.sectionHeader}>
                                <lable>SURROUNDING & LOCALITY DETAILS :</lable>
                            </div>

                            {/* Point 13: Occupant */}
                            <div className={styles.fieldGroup}>
                                <span>13 :</span>
                                <lable>Occupant :</lable>

                                <div className={styles.subField}>
                                    <label htmlFor="OccupationStatus">Occupation Status :</label>
                                    <input
                                        list="OccupationStatusList"
                                        name="OccupationStatus"
                                        id="OccupationStatus"
                                        value={formData.OccupationStatus || formData.occupationStatus || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="OccupationStatusList">
                                        <option value="Fully" />
                                        <option value="Partly" />
                                        <option value="Vacant" />
                                        <option value="Under-Construction" />
                                    </datalist>
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="occupantNamePHF">Name of Occupant :</label>
                                    <input
                                        type="text"
                                        name="occupantNamePHF"
                                        id="occupantNamePHF"
                                        value={formData.occupantNamePHF || formData.OccupantNamePHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="Pincode">Relation with applicant :</label>
                                    <input
                                        type="number"
                                        name="Pincode"
                                        id="Pincode"
                                        value={formData.Pincode || formData.pincode || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* Point 14: Building details */}
                            <div className={styles.fieldGroup}>
                                <span>14 :</span>
                                <lable>Building details :</lable>

                                <div className={styles.subField}>
                                    <label htmlFor="PropertyDemarcatedSeparatly">Property Demarcated :</label>
                                    <input
                                        list="PropertyDemarcatedSeparatlyList"
                                        name="PropertyDemarcatedSeparatly"
                                        id="PropertyDemarcatedSeparatly"
                                        value={formData.PropertyDemarcatedSeparatly || formData.propertyDemarcatedSeparatly || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="PropertyDemarcatedSeparatlyList">
                                        <option value="Yes">Yes</option>
                                        <option value="No">No</option>
                                    </datalist>
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="PropertyIdentifiedThrough">Property Identified through :</label>
                                    <input
                                        list="PropertyIdentifiedThroughList"
                                        name="PropertyIdentifiedThrough"
                                        id="PropertyIdentifiedThrough"
                                        value={formData.PropertyIdentifiedThrough || formData.propertyIdentifiedThrough || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="PropertyIdentifiedThroughList">
                                        <option value="Person met at Site" />
                                    </datalist>
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="TypeOfStructure">Type of Structure :</label>
                                    <input
                                        list="TypeOfStructureList"
                                        name="TypeOfStructure"
                                        id="TypeOfStructure"
                                        value={formData.TypeOfStructure || formData.typeOfStructure || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="TypeOfStructureList">
                                        <option value="RCC" />
                                        <option value="Load Bearing" />
                                        <option value="Steel Structure with bricks wall And AC Sheet roofing" />
                                    </datalist>
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="landPlotAreaPHF">Land / Plot Area :</label>
                                    <input
                                        type="number"
                                        name="landPlotAreaPHF"
                                        id="landPlotAreaPHF"
                                        value={formData.landPlotAreaPHF || formData.LandPlotAreaPHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="noOfBlocks">No of Blocks :</label>
                                    <input
                                        type="text"
                                        name="noOfBlocks"
                                        id="noOfBlocks"
                                        value={formData.noOfBlocks || formData.NoOfBlocks || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div>
                                    <label htmlFor="noOfUnits">No of Units :</label>
                                    <input
                                        type="text"
                                        name="noOfUnits"
                                        id="noOfUnits"
                                        value={formData.noOfUnits || formData.NoOfUnits || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="NoOfFloors">No. of Floors :</label>
                                    <input
                                        list="NoOfFloorsList"
                                        name="NoOfFloors"
                                        id="NoOfFloors"
                                        value={formData.NoOfFloors || formData.noOfFloors || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="NoOfFloorsList">
                                        <option value="Ground + one">Ground + one</option>
                                        <option value="Ground + two">Ground + two</option>
                                        <option value="Ground + Three">Ground + Three</option>
                                    </datalist>
                                </div>
                            </div>
                            {/* Point 14 (Continued): No. of Lifts */}
                            <div className={styles.subField}>
                                <label htmlFor="noOfLiftsPHF">No. of Lifts :</label>
                                <input
                                    type="text"
                                    name="noOfLiftsPHF"
                                    id="noOfLiftsPHF"
                                    value={formData.noOfLiftsPHF || formData.NoOfLiftsPHF || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            <div className={styles.fieldGroup}>
                                <span>15 :</span>
                                <lable>Unit details :</lable>

                                <div className={styles.subField}>
                                    <label htmlFor="locatedOnFloorNoPHF">Located on Floor No. :</label>
                                    <input
                                        type="text"
                                        name="locatedOnFloorNoPHF"
                                        id="locatedOnFloorNoPHF"
                                        value={formData.locatedOnFloorNoPHF || formData.LocatedOnFloorNoPHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="noOfRoomsFloorwise">No. of room (floorwise) :</label>
                                    <input
                                        type="text"
                                        name="noOfRoomsFloorwise"
                                        id="noOfRoomsFloorwise"
                                        value={formData.noOfRoomsFloorwise || formData.NoOfRoomsFloorwise || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="builtUpAreaPHF">Built up area :</label>
                                    <input
                                        type="text"
                                        name="builtUpAreaPHF"
                                        id="builtUpAreaPHF"
                                        value={formData.builtUpAreaPHF || formData.BuiltUpAreaPHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="carpetAreaPHF">Carpet area :</label>
                                    <input
                                        type="text"
                                        name="carpetAreaPHF"
                                        id="carpetAreaPHF"
                                        value={formData.carpetAreaPHF || formData.CarpetAreaPHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="superCarpetAreaPHF">Super Carpet area :</label>
                                    <input
                                        type="text"
                                        name="superCarpetAreaPHF"
                                        id="superCarpetAreaPHF"
                                        value={formData.superCarpetAreaPHF || formData.SuperCarpetAreaPHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className={styles.gridRow}>
                                <div className={styles.subField}>
                                    <label htmlFor="ExternalFinishing">External Finishing :</label>
                                    <input
                                        list="ExternalFinishingList"
                                        name="ExternalFinishing"
                                        id="ExternalFinishing"
                                        value={formData.ExternalFinishing || formData.externalFinishing || ''}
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

                                <div className={styles.subField}>
                                    <label htmlFor="interiorsFinishingPHF">Interiors :</label>
                                    <input
                                        list="InteriorsFinishingPHFList"
                                        name="interiorsFinishingPHF"
                                        id="interiorsFinishingPHF"
                                        value={formData.interiorsFinishingPHF || formData.InteriorsFinishingPHF || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="InteriorsFinishingPHFList">
                                        <option value="Average">Average</option>
                                        <option value="Fair">Fair</option>
                                        <option value="Good">Good</option>
                                        <option value="Very Good">Very Good</option>
                                        <option value="Under-Construction">Under-Construction</option>
                                    </datalist>
                                </div>
                            </div>

                            <div className={styles.gridRow}>
                                <div className={styles.fieldGroup}>
                                    <span>17 :</span>
                                    <label htmlFor="PresentAge">Present Age of the property in yrs :</label>
                                    <input
                                        type="number"
                                        name="PresentAge"
                                        id="PresentAge"
                                        value={formData.PresentAge || formData.presentAge || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="FuturePhysicalLife">Residual life :</label>
                                    <input
                                        type="number"
                                        name="FuturePhysicalLife"
                                        id="FuturePhysicalLife"
                                        value={formData.FuturePhysicalLife || formData.futurePhysicalLife || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                        </>
                    )}

                    {/* PAGE 3: Boundaries */}
                    {currentPage === 3 && (
                        <>

                            <lable>Boundaries :</lable>
                            <div className={styles.gridFiveCol}>
                                <label htmlFor="deedNorth">As per deed :</label>
                                <lable>North</lable>
                                <input
                                    type="text"
                                    name="deedNorth"
                                    id="deedNorth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.deedNorth || formData.DeedNorth || ''}
                                    onChange={handleChange}
                                />
                                <lable>South</lable>
                                <input
                                    type="text"
                                    name="deedSouth"
                                    id="deedSouth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.deedSouth || formData.DeedSouth || ''}
                                    onChange={handleChange}
                                />
                                <lable>East</lable>
                                <input
                                    type="text"
                                    name="deedEast"
                                    id="deedEast"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.deedEast || formData.DeedEast || ''}
                                    onChange={handleChange}
                                />
                                <lable>West</lable>
                                <input
                                    type="text"
                                    name="deedWest"
                                    id="deedWest"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.deedWest || formData.DeedWest || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.gridFiveCol}>
                                <label htmlFor="siteNorth">Actual at site :</label>
                                <lable>North</lable>
                                <input
                                    type="text"
                                    name="siteNorth"
                                    id="siteNorth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.siteNorth || formData.SiteNorth || ''}
                                    onChange={handleChange}
                                />
                                <lable>South</lable>
                                <input
                                    type="text"
                                    name="siteSouth"
                                    id="siteSouth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.siteSouth || formData.SiteSouth || ''}
                                    onChange={handleChange}
                                />
                                <lable>East</lable>
                                <input
                                    type="text"
                                    name="siteEast"
                                    id="siteEast"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.siteEast || formData.SiteEast || ''}
                                    onChange={handleChange}
                                />
                                <lable>West</lable>
                                <input
                                    type="text"
                                    name="siteWest"
                                    id="siteWest"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.siteWest || formData.SiteWest || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.gridRow}>
                                <div className={styles.fieldGroup}>
                                    <span>29.</span>
                                    <label htmlFor="BoundariesMatching">Boundaries Matching :</label>
                                    <input
                                        list="BoundariesMatchingList"
                                        type="text"
                                        name="BoundariesMatching"
                                        id="BoundariesMatching"
                                        value={formData.BoundariesMatching || formData.boundariesMatching || ''}
                                        onChange={handleChange}
                                    />
                                    <datalist id="BoundariesMatchingList">
                                        <option value="Yes" />
                                        <option value="No" />
                                    </datalist>
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="demolitionRiskPHF">
                                        Demolition List/ Risk - (Yes/ No/Low/High) :
                                    </label>
                                    <input
                                        type="text"
                                        name="demolitionRiskPHF"
                                        id="demolitionRiskPHF"
                                        value={formData.demolitionRiskPHF || formData.DemolitionRiskPHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* Point 28.1: DIMENSIONS */}

                            <span>28.1 :</span>
                            <lable>DIMENSIONS :</lable>

                            <div className={styles.gridFiveCol}>
                                <label htmlFor="dimDeedNorth">As per deed :</label>
                                <lable>North</lable>
                                <input
                                    type="text"
                                    name="dimDeedNorth"
                                    id="dimDeedNorth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimDeedNorth || formData.DimDeedNorth || ''}
                                    onChange={handleChange}
                                />
                                <lable>South</lable>
                                <input
                                    type="text"
                                    name="dimDeedSouth"
                                    id="dimDeedSouth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimDeedSouth || formData.DimDeedSouth || ''}
                                    onChange={handleChange}
                                />
                                <lable>East</lable>
                                <input
                                    type="text"
                                    name="dimDeedEast"
                                    id="dimDeedEast"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimDeedEast || formData.DimDeedEast || ''}
                                    onChange={handleChange}
                                />
                                <lable>West</lable>
                                <input
                                    type="text"
                                    name="dimDeedWest"
                                    id="dimDeedWest"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimDeedWest || formData.DimDeedWest || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className={styles.gridFiveCol}>
                                <label htmlFor="dimSiteNorth">Actual at site :</label>
                                <lable>North</lable>
                                <input
                                    type="text"
                                    name="dimSiteNorth"
                                    id="dimSiteNorth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimSiteNorth || formData.DimSiteNorth || ''}
                                    onChange={handleChange}
                                />
                                <lable>South</lable>
                                <input
                                    type="text"
                                    name="dimSiteSouth"
                                    id="dimSiteSouth"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimSiteSouth || formData.DimSiteSouth || ''}
                                    onChange={handleChange}
                                />
                                <lable>East</lable>
                                <input
                                    type="text"
                                    name="dimSiteEast"
                                    id="dimSiteEast"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimSiteEast || formData.DimSiteEast || ''}
                                    onChange={handleChange}
                                />
                                <lable>West</lable>
                                <input
                                    type="text"
                                    name="dimSiteWest"
                                    id="dimSiteWest"
                                    placeholder=""
                                    className={styles.input}
                                    value={formData.dimSiteWest || formData.DimSiteWest || ''}
                                    onChange={handleChange}
                                />
                            </div>
                        </>
                    )}

                    {/* PAGE 4: Area & Accommodation */}
                    {currentPage === 4 && (
                        <>
                            <span>22 :</span>
                            <lable>Floor wise area (In Sqft) :</lable>

                            <div className={styles.gridSixCol}>
                                <lable>Floors :</lable>





                            </div>

                            {/* Ground floor */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorGroundArea">Ground floor :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input
                                    type="text"
                                    name="floorGroundArea"
                                    id="floorGroundArea"
                                    value={formData.floorGroundArea || formData.FloorGroundArea || ''}
                                    onChange={handleChange}
                                    className={styles.input}
                                />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input
                                    type="text"
                                    name="permGroundArea"
                                    value={formData.permGroundArea || formData.PermGroundArea || ''}
                                    onChange={handleChange}
                                    className={styles.input}
                                />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input
                                    type="text"
                                    name="adoptGroundArea"
                                    value={formData.adoptGroundArea || formData.AdoptGroundArea || ''}
                                    onChange={handleChange}
                                    className={styles.input}
                                />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input
                                    type="text"
                                    name="excessGroundArea"
                                    value={formData.excessGroundArea || formData.ExcessGroundArea || ''}
                                    onChange={handleChange}
                                    className={styles.input}
                                />
                                <lable>Excess (%) :</lable>
                                <input
                                    type="text"
                                    name="excessGroundPct"
                                    placeholder=""
                                    value={formData.excessGroundPct || formData.ExcessGroundPct || ''}
                                    onChange={handleChange}
                                    className={styles.input}
                                />
                            </div>

                            {/* First floor */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorFirstArea">First floor :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorFirstArea" id="floorFirstArea" value={formData.floorFirstArea || formData.FloorFirstArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permFirstArea" value={formData.permFirstArea || formData.PermFirstArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptFirstArea" value={formData.adoptFirstArea || formData.AdoptFirstArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessFirstArea" value={formData.excessFirstArea || formData.ExcessFirstArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessFirstPct" value={formData.excessFirstPct || formData.ExcessFirstPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>

                            {/* Second floor */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorSecondArea">Second floor :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorSecondArea" id="floorSecondArea" value={formData.floorSecondArea || formData.FloorSecondArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permSecondArea" value={formData.permSecondArea || formData.PermSecondArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptSecondArea" value={formData.adoptSecondArea || formData.AdoptSecondArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessSecondArea" value={formData.excessSecondArea || formData.ExcessSecondArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessSecondPct" value={formData.excessSecondPct || formData.ExcessSecondPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>

                            {/* Third floor */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorThirdArea">Third floor :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorThirdArea" id="floorThirdArea" value={formData.floorThirdArea || formData.FloorThirdArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permThirdArea" value={formData.permThirdArea || formData.PermThirdArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptThirdArea" value={formData.adoptThirdArea || formData.AdoptThirdArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessThirdArea" value={formData.excessThirdArea || formData.ExcessThirdArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessThirdPct" value={formData.excessThirdPct || formData.ExcessThirdPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>

                            {/* Fourth floor */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorFourthArea">Fourth floor :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorFourthArea" id="floorFourthArea" value={formData.floorFourthArea || formData.FloorFourthArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permFourthArea" value={formData.permFourthArea || formData.PermFourthArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptFourthArea" value={formData.adoptFourthArea || formData.AdoptFourthArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessFourthArea" value={formData.excessFourthArea || formData.ExcessFourthArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessFourthPct" value={formData.excessFourthPct || formData.ExcessFourthPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>

                            {/* Sixth floor */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorSixthArea">Sixth floor :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorSixthArea" id="floorSixthArea" value={formData.floorSixthArea || formData.FloorSixthArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permSixthArea" value={formData.permSixthArea || formData.PermSixthArea || ''} onChange={handleChange} className={styles.input} />

                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptSixthArea" value={formData.adoptSixthArea || formData.AdoptSixthArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessSixthArea" value={formData.excessSixthArea || formData.ExcessSixthArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessSixthPct" value={formData.excessSixthPct || formData.ExcessSixthPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>

                            {/* Seventh floor */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorSeventhArea">Seventh floor :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorSeventhArea" id="floorSeventhArea" value={formData.floorSeventhArea || formData.FloorSeventhArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permSeventhArea" value={formData.permSeventhArea || formData.PermSeventhArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptSeventhArea" value={formData.adoptSeventhArea || formData.AdoptSeventhArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessSeventhArea" value={formData.excessSeventhArea || formData.ExcessSeventhArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessSeventhPct" value={formData.excessSeventhPct || formData.ExcessSeventhPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>

                            {/* Flat Area */}
                            <div className={styles.gridSixCol}>
                                <label htmlFor="floorFlatArea">Flat Area :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorFlatArea" id="floorFlatArea" value={formData.floorFlatArea || formData.FloorFlatArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permFlatArea" value={formData.permFlatArea || formData.PermFlatArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptFlatArea" value={formData.adoptFlatArea || formData.AdoptFlatArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessFlatArea" value={formData.excessFlatArea || formData.ExcessFlatArea || ''} onChange={handleChange} className={styles.input} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessFlatPct" value={formData.excessFlatPct || formData.ExcessFlatPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>

                            {/* Total Area */}
                            <div className={styles.gridSixCol}>
                                <label>Total Area :</label>
                                <lable>Actual Built Up (Sq Ft)</lable>
                                <input type="text" name="floorTotalArea" value={formData.floorTotalArea || formData.FloorTotalArea || ''} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} />
                                <lable>Permissible area / Sanctioned area (Sq Ft)</lable>
                                <input type="text" name="permTotalArea" value={formData.permTotalArea || formData.PermTotalArea || ''} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} />
                                <lable>Adopted area (Sq Ft)</lable>
                                <input type="text" name="adoptTotalArea" value={formData.adoptTotalArea || formData.AdoptTotalArea || ''} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} />
                                <lable>Excess Coverage (Sq Ft) :</lable>
                                <input type="text" name="excessTotalArea" value={formData.excessTotalArea || formData.ExcessTotalArea || ''} readOnly className={styles.input} style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }} />
                                <lable>Excess (%) :</lable>
                                <input type="text" name="excessTotalPct" value={formData.excessTotalPct || formData.ExcessTotalPct || ''} onChange={handleChange} placeholder="" className={styles.input} />
                            </div>
                        </>
                    )}

                    {/* PAGE 5: Building Approvals & Related Documents */}
                    {currentPage === 5 && (
                        <>
                            {/* Section Header */}
                            <div className={styles.sectionHeader}>
                                <lable>SANCTION PLAN APPROVAL & OTHER DOCUMENTS DETAILS :</lable>
                            </div>

                            {/* Point 18 */}
                            <div className={styles.fieldGroup}>
                                <span>18 :</span>
                                <label htmlFor="LayoutplanDetails">Sanctioned plans / approval no :</label>
                                <input
                                    type="text"
                                    name="LayoutplanDetails"
                                    id="LayoutplanDetails"
                                    value={formData.LayoutplanDetails || formData.layoutplanDetails || ''}
                                    onChange={handleChange}
                                />
                            </div>
                            {/* Point 19 */}
                            <div className={styles.fieldGroup}>
                                <span>19 :</span>
                                <label htmlFor="OwnershipDocuments">Ownership Documents :</label>
                                <input
                                    type="text"
                                    name="OwnershipDocuments"
                                    id="OwnershipDocuments"
                                    value={formData.OwnershipDocuments || formData.ownershipDocuments || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 20 */}
                            <div className={styles.fieldGroup}>
                                <span>20 :</span>
                                <label htmlFor="propertyDocumentsPHF">Property documents :</label>
                                <input
                                    type="text"
                                    name="propertyDocumentsPHF"
                                    id="propertyDocumentsPHF"
                                    value={formData.propertyDocumentsPHF || formData.PropertyDocumentsPHF || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            <div>
                                <span>21 :</span>
                                <lable>Setbacks :</lable>

                                {/* Front */}
                                <div>
                                    <label htmlFor="frontPlanSetback">Front :</label>
                                    <lable>As per plan / Bye laws</lable>
                                    <input
                                        type="text"
                                        name="frontPlanSetback"
                                        id="frontPlanSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.frontPlanSetback || formData.FrontPlanSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Actual at site</lable>
                                    <input
                                        type="text"
                                        name="frontActualSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.frontActualSetback || formData.FrontActualSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Deviation</lable>
                                    <input
                                        type="text"
                                        name="frontDeviationSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.frontDeviationSetback || formData.FrontDeviationSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Remarks, if any</lable>
                                    <input
                                        type="text"
                                        name="frontRemarksSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.frontRemarksSetback || formData.FrontRemarksSetback || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Side1 (Left) */}
                                <div className={styles.gridFiveCol}>
                                    <label htmlFor="side1PlanSetback">Side1 (Left) :</label>
                                    <lable>As per plan / Bye laws</lable>
                                    <input
                                        type="text"
                                        name="side1PlanSetback"
                                        id="side1PlanSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side1PlanSetback || formData.Side1PlanSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Actual at site</lable>
                                    <input
                                        type="text"
                                        name="side1ActualSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side1ActualSetback || formData.Side1ActualSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Deviation</lable>
                                    <input
                                        type="text"
                                        name="side1DeviationSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side1DeviationSetback || formData.Side1DeviationSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Remarks, if any</lable>
                                    <input
                                        type="text"
                                        name="side1RemarksSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side1RemarksSetback || formData.Side1RemarksSetback || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Side2 (Right) */}
                                <div className={styles.gridFiveCol}>
                                    <lable>As per plan / Bye laws</lable>
                                    <label htmlFor="side2PlanSetback">Side2 (Right) :</label>
                                    <input
                                        type="text"
                                        name="side2PlanSetback"
                                        id="side2PlanSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side2PlanSetback || formData.Side2PlanSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Actual at site</lable>
                                    <input
                                        type="text"
                                        name="side2ActualSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side2ActualSetback || formData.Side2ActualSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Deviation</lable>
                                    <input
                                        type="text"
                                        name="side2DeviationSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side2DeviationSetback || formData.Side2DeviationSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Remarks, if any</lable>
                                    <input
                                        type="text"
                                        name="side2RemarksSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.side2RemarksSetback || formData.Side2RemarksSetback || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                {/* Rear */}
                                <div className={styles.gridFiveCol}>
                                    <label htmlFor="rearPlanSetback">Rear :</label>
                                    <lable>As per plan / Bye laws</lable>
                                    <input
                                        type="text"
                                        name="rearPlanSetback"
                                        id="rearPlanSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.rearPlanSetback || formData.RearPlanSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Actual at site</lable>
                                    <input
                                        type="text"
                                        name="rearActualSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.rearActualSetback || formData.RearActualSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Deviation</lable>
                                    <input
                                        type="text"
                                        name="rearDeviationSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.rearDeviationSetback || formData.RearDeviationSetback || ''}
                                        onChange={handleChange}
                                    />
                                    <lable>Remarks, if any</lable>
                                    <input
                                        type="text"
                                        name="rearRemarksSetback"
                                        placeholder=""
                                        className={styles.input}
                                        value={formData.rearRemarksSetback || formData.RearRemarksSetback || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {/* PAGE 6: Property Valuation */}
                    {currentPage === 6 && (
                        <>
                            {/* Valuation Section Headers */}

                            <lable>VALUATION OF THE SUBJECT PROPERTY (Photographs as per Annexure I) :</lable>
                            <lable>(A) Description of Constructed Area and Rates :</lable>



                            {/* Point 23: Description of Constructed Area and Rates */}
                            <div className={styles.fieldGroup}>
                                <span>23 :</span>

                                <div className={styles.gridFourCol}>
                                    <lable>Description :</lable>



                                </div>

                                {/* Land (Sq yd) */}
                                <div className={styles.gridFourCol}>
                                    <label htmlFor="areaLand">Land (Sq yd) :</label>
                                    <lable>Area</lable>
                                    <input
                                        type="text"
                                        name="areaLand"
                                        id="areaLand"
                                        value={formData.areaLand || formData.AreaLand || ''}
                                        onChange={handleChange}
                                        className={styles.input}
                                    />
                                    <lable>Rate</lable>
                                    <input
                                        type="text"
                                        name="rateLand"
                                        value={formData.rateLand || formData.RateLand || ''}
                                        onChange={handleChange}
                                        className={styles.input}
                                    />
                                    <lable>Amount (In Rs.)</lable>
                                    <input
                                        type="text"
                                        name="amountLand"
                                        value={formData.amountLand || formData.AmountLand || ''}
                                        readOnly
                                        className={styles.input}
                                        style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }}
                                    />
                                </div>

                                {/* Construction (Sq Ft) */}
                                <div className={styles.gridFourCol}>
                                    <label htmlFor="areaConstruction">Construction (Sq Ft) :</label>
                                    <lable>Area</lable>
                                    <input
                                        type="text"
                                        name="areaConstruction"
                                        id="areaConstruction"
                                        value={formData.areaConstruction || formData.AreaConstruction || ''}
                                        onChange={handleChange}
                                        className={styles.input}
                                    />
                                    <lable>Rate</lable>
                                    <input
                                        type="text"
                                        name="rateConstruction"
                                        value={formData.rateConstruction || formData.RateConstruction || ''}
                                        onChange={handleChange}
                                        className={styles.input}
                                    />
                                    <lable>Amount (In Rs.)</lable>
                                    <input
                                        type="text"
                                        name="amountConstruction"
                                        value={formData.amountConstruction || formData.AmountConstruction || ''}
                                        readOnly
                                        className={styles.input}
                                        style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }}
                                    />
                                </div>

                                {/* Flat / SHOP */}
                                <div className={styles.gridFourCol}>
                                    <label htmlFor="areaFlatShop">Flat / SHOP :</label>
                                    <lable>Area</lable>
                                    <input
                                        type="text"
                                        name="areaFlatShop"
                                        id="areaFlatShop"
                                        value={formData.areaFlatShop || formData.AreaFlatShop || ''}
                                        onChange={handleChange}
                                        className={styles.input}
                                    />
                                    <lable>Rate</lable>
                                    <input
                                        type="text"
                                        name="rateFlatShop"
                                        value={formData.rateFlatShop || formData.RateFlatShop || ''}
                                        onChange={handleChange}
                                        className={styles.input}
                                    />
                                    <lable>Amount (In Rs.)</lable>
                                    <input
                                        type="text"
                                        name="amountFlatShop"
                                        value={formData.amountFlatShop || formData.AmountFlatShop || ''}
                                        readOnly
                                        className={styles.input}
                                        style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }}
                                    /></div>
                            </div>
                        </>
                    )}

                    {/* PAGE 7: NDMA Parameters */}
                    {currentPage === 7 && (
                        <>

                            <div className={styles.fieldGroup}>
                                <span>30.</span>
                                <lable>NDMA Parameters :</lable>

                                {/* Row 1 */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="natureOfBuilding">Nature of Building / Wing :</label>
                                        <input
                                            list="NatureOfBuildingList"
                                            name="natureOfBuilding"
                                            id="natureOfBuilding"
                                            value={formData.natureOfBuilding || formData.NatureOfBuilding || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="NatureOfBuildingList">
                                            <option value="RESIDENTIAL" />
                                            <option value="COMMERCIAL" />
                                            <option value="INDUSTRIAL" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="RoofConstruction">Structure Type :</label>
                                        <input
                                            list="RoofConstructionList"
                                            name="RoofConstruction"
                                            id="RoofConstruction"
                                            value={formData.RoofConstruction || formData.roofConstruction || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="RoofConstructionList">
                                            <option value="RCC" />
                                            <option value="Load Bearing" />
                                            <option value="Under-Construction" />
                                            <option value="GI Structure" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="TypesOfFlooring">Types of flooring :</label>
                                        <input
                                            list="TypesOfFlooringList"
                                            name="TypesOfFlooring"
                                            id="TypesOfFlooring"
                                            value={formData.TypesOfFlooring || formData.typesOfFlooring || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="TypesOfFlooringList">
                                            <option value="Vitrified">Vitrified</option>
                                            <option value="Granite">Granite</option>
                                            <option value="Marble">Marble</option>
                                            <option value="Italian Marble Flooring">Italian Marble Flooring</option>
                                            <option value="Mosaic tile">Mosaic tile</option>
                                            <option value="Kota">Kota</option>
                                        </datalist>
                                    </div>
                                </div>

                                {/* Row 2 */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="flooringTypePHF">Type of Masonry :</label>
                                        <input
                                            list="FlooringTypePHFList"
                                            name="flooringTypePHF"
                                            id="flooringTypePHF"
                                            value={formData.flooringTypePHF || formData.FlooringTypePHF || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="FlooringTypePHFList">
                                            <option value="BRICK Masonry">Brick Masonry</option>
                                            <option value="Stone Masonry">Stone Masonry</option>
                                            <option value="Concrete Block Masonry">Concrete Block Masonry</option>
                                            <option value="AAC Block Masonry">AAC Block Masonry</option>
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="PropertyFallsUnderSeismicZone">
                                            Property falls under Seismic Zone :
                                        </label>
                                        <input
                                            list="SeismicZonePHFList"
                                            name="PropertyFallsUnderSeismicZone"
                                            id="PropertyFallsUnderSeismicZone"
                                            value={formData.PropertyFallsUnderSeismicZone || formData.propertyFallsUnderSeismicZone || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="SeismicZonePHFList">
                                            <option value="Zone III" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="shapeOfBuilding">Shape of Building :</label>
                                        <input
                                            list="ShapeOfBuildingList"
                                            name="shapeOfBuilding"
                                            id="shapeOfBuilding"
                                            value={formData.shapeOfBuilding || formData.ShapeOfBuilding || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="ShapeOfBuildingList">
                                            <option value="Regular" />
                                        </datalist>
                                    </div>
                                </div>

                                {/* Row 3 */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="mortarType">Mortar Type :</label>
                                        <input
                                            list="MortarTypeList"
                                            name="mortarType"
                                            id="mortarType"
                                            value={formData.mortarType || formData.MortarType || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="MortarTypeList">
                                            <option value="Cement Concrete" />
                                            <option value="Lime morter" />
                                            <option value="Gauged mortar" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="roofType">Roof Type :</label>
                                        <input
                                            list="RoofTypeList"
                                            name="roofType"
                                            id="roofType"
                                            value={formData.roofType || formData.RoofType || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="RoofTypeList">
                                            <option value="RCC" />
                                            <option value="Load Bearing" />
                                            <option value="Under-Construction" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="fireExitAvailable">Fire Exit Available :</label>
                                        <input
                                            list="FireExitList"
                                            name="fireExitAvailable"
                                            id="fireExitAvailable"
                                            value={formData.fireExitAvailable || formData.FireExitAvailable || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="FireExitList">
                                            <option value="Available" />
                                            <option value="Not Available" />
                                        </datalist>
                                    </div>
                                </div>
                            </div>

                            <div className={styles.subGroup}>
                                {/* Row 1: Concrete Grade, Flood Prone Area & Steel Grade */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="concreteGrade">Concrete Grade :</label>
                                        <input
                                            list="ConcreteGradeList"
                                            name="concreteGrade"
                                            id="concreteGrade"
                                            value={formData.concreteGrade || formData.ConcreteGrade || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="ConcreteGradeList">
                                            <option value="M15" />
                                            <option value="M20" />
                                            <option value="M25" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="PropertyFallsUnderFloodZone">Flood Prone Area :</label>
                                        <input
                                            list="FloodZoneList"
                                            name="PropertyFallsUnderFloodZone"
                                            id="PropertyFallsUnderFloodZone"
                                            value={formData.PropertyFallsUnderFloodZone || formData.propertyFallsUnderFloodZone || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="FloodZoneList">
                                            <option value="Yes" />
                                            <option value="No" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="steelGrade">Steel Grade :</label>
                                        <input
                                            list="SteelGradeList"
                                            name="steelGrade"
                                            id="steelGrade"
                                            value={formData.steelGrade || formData.SteelGrade || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="SteelGradeList">
                                            <option value="Fe415" />
                                            <option value="Fe500" />
                                        </datalist>
                                    </div>
                                </div>

                                {/* Row 2: Expansion Joint, Projected Parts & Ground Slope */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="expansionJoinAvailable">Expansion Joint Available :</label>
                                        <input
                                            list="ExpansionJoinList"
                                            name="expansionJoinAvailable"
                                            id="expansionJoinAvailable"
                                            value={formData.expansionJoinAvailable || formData.ExpansionJoinAvailable || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="ExpansionJoinList">
                                            <option value="Available" />
                                            <option value="Not Available" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="projectedPartsAvailable">Projected Parts Available :</label>
                                        <input
                                            list="ProjectedPartsList"
                                            name="projectedPartsAvailable"
                                            id="projectedPartsAvailable"
                                            value={formData.projectedPartsAvailable || formData.ProjectedPartsAvailable || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="ProjectedPartsList">
                                            <option value="Available" />
                                            <option value="Not Available" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="groundSlopMoreThan20">Ground Slope More Than 20 % :</label>
                                        <input
                                            list="GroundSlopList"
                                            name="groundSlopMoreThan20"
                                            id="groundSlopMoreThan20"
                                            value={formData.groundSlopMoreThan20 || formData.GroundSlopMoreThan20 || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="GroundSlopList">
                                            <option value="Yes" />
                                            <option value="No" />
                                        </datalist>
                                    </div>
                                </div>

                                {/* Row 3: Structural System, Soil Type & Soil Liquefiable */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="structuralSystem">Structural System :</label>
                                        <input
                                            list="StructuralSystemList"
                                            name="structuralSystem"
                                            id="structuralSystem"
                                            value={formData.structuralSystem || formData.StructuralSystem || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="StructuralSystemList">
                                            <option value="RCC Frame" />
                                            <option value="Load Bearing" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="soilType">Soil Type :</label>
                                        <input
                                            list="SoilTypeList"
                                            name="soilType"
                                            id="soilType"
                                            value={formData.soilType || formData.SoilType || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="SoilTypeList">
                                            <option value="Hard" />
                                            <option value="Medium" />
                                            <option value="Soft" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="soilLiquefiable">Soil Liquefiable :</label>
                                        <input
                                            list="SoilLiquefiableList"
                                            name="soilLiquefiable"
                                            id="soilLiquefiable"
                                            value={formData.soilLiquefiable || formData.SoilLiquefiable || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="SoilLiquefiableList">
                                            <option value="Yes" />
                                            <option value="No" />
                                        </datalist>
                                    </div>
                                </div>

                                {/* Row 4: Environment Exposure, Plan Aspect Ratio & Soil Slope Vulnerable */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="environmentExposurePHF">Environment Exposure Condition :</label>
                                        <input
                                            list="EnvironmentExposurePHFList"
                                            name="environmentExposurePHF"
                                            id="environmentExposurePHF"
                                            value={formData.environmentExposurePHF || formData.EnvironmentExposurePHF || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="EnvironmentExposurePHFList">
                                            <option value="Mild" />
                                            <option value="Moderate" />
                                            <option value="Severe" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="planAspectRatio">Plan Aspect Ratio :</label>
                                        <input
                                            type="text"
                                            name="planAspectRatio"
                                            id="planAspectRatio"
                                            value={formData.planAspectRatio || formData.PlanAspectRatio || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="soilSlopVulnerable">
                                            Soil Slope Vulnerable To Liquefiable :
                                        </label>
                                        <input
                                            list="SoilSlopList"
                                            name="soilSlopVulnerable"
                                            id="soilSlopVulnerable"
                                            value={formData.soilSlopVulnerable || formData.SoilSlopVulnerable || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="SoilSlopList">
                                            <option value="Yes" />
                                            <option value="No" />
                                        </datalist>
                                    </div>
                                </div>

                                {/* Row 5: Cyclone Zone, Coastal Regulatory Zone & Soil Strata */}
                                <div className={styles.gridThreeCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="cycloneZoneWindSpeed">Cyclone Zone - Wind Speed :</label>
                                        <input
                                            type="text"
                                            name="cycloneZoneWindSpeed"
                                            id="cycloneZoneWindSpeed"
                                            value={formData.cycloneZoneWindSpeed || formData.CycloneZoneWindSpeed || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="coastalRegulatoryZone">Coastal Regulatory Zone :</label>
                                        <input
                                            list="CoastalRegulatoryList"
                                            name="coastalRegulatoryZone"
                                            id="coastalRegulatoryZone"
                                            value={formData.coastalRegulatoryZone || formData.CoastalRegulatoryZone || ''}
                                            onChange={handleChange}
                                        />
                                        <datalist id="CoastalRegulatoryList">
                                            <option value="Yes" />
                                            <option value="No" />
                                        </datalist>
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="soilStrata">Soil Strata :</label>
                                        <input
                                            type="text"
                                            name="soilStrata"
                                            id="soilStrata"
                                            value={formData.soilStrata || formData.SoilStrata || ''}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                            </div>
                        </>
                    )}

                    {/* PAGE 8: Stage of Construction */}
                    {currentPage === 8 && (
                        <>
                            <div className={styles.gridRow}>
                                <div className={styles.subField}>
                                    <label htmlFor="PercentageCompletion">Stage of construction :</label>
                                    <input
                                        type="text"
                                        name="PercentageCompletion"
                                        id="PercentageCompletion"
                                        value={formData.PercentageCompletion || formData.percentageCompletion || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="RecommendedConstructionValue">
                                        Recommended Construction Stage :
                                    </label>
                                    <input
                                        type="text"
                                        name="RecommendedConstructionValue"
                                        id="RecommendedConstructionValue"
                                        value={formData.RecommendedConstructionValue || formData.recommendedConstructionValue || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {/* PAGE 9: Guideline & Distress/Forced sale Value */}
                    {currentPage === 9 && (
                        <>
                            {/* Point 24: Value of Extra Amenities */}
                            <div className={styles.fieldGroup}>
                                <span>24 :</span>
                                <lable>(B) Value of Extra Amenities if applicable :</lable>

                                <div className={styles.gridFourCol}>
                                    <div className={styles.subField}>
                                        <label htmlFor="amenityIdcPlc">IDC / PLC / Power Backup :</label>
                                        <input
                                            type="text"
                                            name="amenityIdcPlc"
                                            id="amenityIdcPlc"
                                            placeholder=""
                                            className={styles.input}
                                            value={formData.amenityIdcPlc || formData.AmenityIdcPlc || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="amenityPlc">PLC :</label>
                                        <input
                                            type="text"
                                            name="amenityPlc"
                                            id="amenityPlc"
                                            placeholder=""
                                            className={styles.input}
                                            value={formData.amenityPlc || formData.AmenityPlc || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="amenityCarParking">Car Parking :</label>
                                        <input
                                            type="text"
                                            name="amenityCarParking"
                                            id="amenityCarParking"
                                            placeholder=""
                                            className={styles.input}
                                            value={formData.amenityCarParking || formData.AmenityCarParking || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="amenityOthers">Others :</label>
                                        <input
                                            type="text"
                                            name="amenityOthers"
                                            id="amenityOthers"
                                            placeholder=""
                                            className={styles.input}
                                            value={formData.amenityOthers || formData.AmenityOthers || ''}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="totalAmenitiesCharges">Total Amenities charges :</label>
                                    <input
                                        type="text"
                                        name="totalAmenitiesCharges"
                                        id="totalAmenitiesCharges"
                                        value={formData.totalAmenitiesCharges || formData.TotalAmenitiesCharges || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* A+B Summary Values */}
                            <div>
                                <lable>A+B :</lable>

                                <div className={styles.subField}>
                                    <label htmlFor="realizableValuePHF">
                                        Realizable Value of Property at present stage :
                                    </label>
                                    <input
                                        type="text"
                                        name="realizableValuePHF"
                                        id="realizableValuePHF"
                                        value={formData.realizableValuePHF || formData.RealizableValuePHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="realizableValueAfter100">
                                        Realizable Value of Property After 100% :
                                    </label>
                                    <input
                                        type="text"
                                        name="realizableValueAfter100"
                                        id="realizableValueAfter100"
                                        value={formData.realizableValueAfter100 || formData.RealizableValueAfter100 || ''}
                                        readOnly
                                        className={styles.input}
                                        style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }}
                                    />
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="distressForceValue">
                                        Distress Force Value (80 % OF Realizable Value) :
                                    </label>
                                    <input
                                        type="text"
                                        name="distressForceValue"
                                        id="distressForceValue"
                                        value={formData.distressForceValue || formData.DistressForceValue || ''}
                                        readOnly
                                        className={styles.input}
                                        style={{ backgroundColor: '#f0f4ff', fontWeight: '700' }}
                                    />
                                </div>
                            </div>

                            {/* Point 26: Approx. Rentals */}
                            <div className={styles.fieldGroup}>
                                <span>26 :</span>
                                <label htmlFor="approxRentals">
                                    Approx. Rentals in case of 100% complete property (Rs. Per Month) :
                                </label>
                                <input
                                    type="text"
                                    name="approxRentals"
                                    id="approxRentals"
                                    value={formData.approxRentals || formData.ApproxRentals || ''}
                                    onChange={handleChange}
                                />
                            </div>

                            {/* Point 27: Government Guidelines Value */}
                            <div className={styles.fieldGroup}>
                                <span>27 :</span>

                                <div className={styles.subField}>
                                    <label htmlFor="LandValue">Government Guidelines Value :</label>
                                    <input
                                        type="text"
                                        name="LandValue"
                                        id="LandValue"
                                        value={formData.LandValue || formData.landValue || ''}
                                        onChange={handleChange}
                                    />
                                </div>

                                <div className={styles.gridRow}>
                                    <div className={styles.subField}>
                                        <label htmlFor="LandPlotArea">Land/plot Area (in Sq.ft.) :</label>
                                        <input
                                            type="text"
                                            name="LandPlotArea"
                                            id="LandPlotArea"
                                            value={formData.LandPlotArea || formData.landPlotArea || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.subField}>
                                        <label htmlFor="landPlotAreaDoc">Land/plot Area (in Sq.ft.) :</label>
                                        <input
                                            type="text"
                                            name="landPlotAreaDoc"
                                            id="landPlotAreaDoc"
                                            value={formData.landPlotAreaDoc || formData.LandPlotAreaDoc || ''}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>

                                <div className={styles.subField}>
                                    <label htmlFor="valueLandPHF">Value of Land :</label>
                                    <input
                                        type="text"
                                        name="valueLandPHF"
                                        id="valueLandPHF"
                                        value={formData.valueLandPHF || formData.ValueLandPHF || ''}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {/* PAGE 10: Remarks/Observations */}
                    {currentPage === 10 && (
                        <>
                            {/* Remarks / Observation */}
                            <div className={styles.subGroup}>
                                <h5>Remarks/Observation :</h5>

                                {[1, 2, 3, 4, 5].map((n) => (
                                    <div className={styles.fieldGroup} key={n}>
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
                                            <option value="" />
                                            <option value="Address - " />
                                            <option value="Area " />
                                            <option value="Report released on the basis of Sale Deed Draft, Sanction Plan, index II,Commencement Certificate, Approved Drawing plan" />
                                            <option value="Unit number, Name plate and society board is not displayed on site. Property is identified through Person met at the site" />
                                        </datalist>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {/* PAGE 11: Declaration */}
                    {currentPage === 11 && (
                        <>
                            <div className={styles.formSection}>
                                {/* Declaration Section */}
                                <div className={styles.subGroup}>

                                    <p>
                                        <lable>Declaration : (We hereby declare that)</lable>
                                        <br />
                                        • We have no direct or indirect interest in the property valued.
                                        <br />
                                        • The property was inspected by our authorized representative along with the owner’s representative and information furnished in the report is true &amp; correct to the best of our knowledge &amp; as per the documents provided by financial Institution or Property Owner (we have not done any due diligence on the documents shared with us for the purpose of this valuation).
                                        <br />
                                        • This report is for technical valuation and should not be read in any legal context. Report does not certify or confirm any ownership or title or physical/legal possession of the property that has been valued thus financial firm or client should independently verify authenticity of all title &amp; other documents.
                                        <br />
                                        • The market value indicated in the report, is an opinion of the value prevailing on the date moreover financial firm or client is free to obtain other Independent opinions on the same.
                                        <br />
                                        • The fair Market value of such properties vary, depending on the future market conditions and scenarios thus the valuation needs to be periodically reviewed.
                                        <br />
                                        • Compliance with statutory regulations pertaining to mortgage or property loans is the responsibility of the lending institutions. Legal Opinion on the subject property is also the responsibility of lending institution.
                                        <br />
                                        • We have never been debarred or convicted by any court of law. The valuation report has been prepared for mortgage purpose.
                                        <br />
                                        • I have not been found guilty of misconduct in my professional capacity.
                                        <br />
                                        • The collective liability of shall not in any event exceed the professional fee charged for the Project.
                                    </p>
                                </div>

                                {/* Place & Authorized Signatory */}
                                <div className={styles.gridRow}>
                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="placePHF">Place :</label>
                                        <input
                                            type="text"
                                            name="placePHF"
                                            id="placePHF"
                                            value={formData.placePHF || formData.PlacePHF || ''}
                                            onChange={handleChange}
                                        />
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="authorizedSignatory">Authorized Signatory :</label>
                                        <input
                                            type="text"
                                            name="authorizedSignatory"
                                            id="authorizedSignatory"
                                            value={formData.authorizedSignatory || formData.AuthorizedSignatory || ''}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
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
                            {(formData.satelliteMap || formData.SatelliteMap) && (
                                <div className={styles.imagePreview}>
                                    <img
                                        src={formData.satelliteMap || formData.SatelliteMap}
                                        alt="Satellite Map Preview"
                                        className={styles.previewImage}
                                    />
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

                            <label htmlFor="kitchen">Upload photo Kichen :</label><br />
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

                            <label htmlFor="bedroom">Upload photo Bedroom :</label><br />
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

                            <label htmlFor="otherRoom">Upload photo other room :</label><br />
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

                            <label htmlFor="otherPhoto">Upload photo other photo :</label><br />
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

                            <label htmlFor="externalPhoto">Upload photo external photo :</label><br />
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

                            <label htmlFor="frontSite">Upload photo front site :</label><br />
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

                            <label htmlFor="roadSite">Upload photo road site :</label><br />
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

                            <label htmlFor="selfieWithProperty">Upload photo selfie with property :</label><br />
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

                            <label htmlFor="selfieWithPerson">Upload photo selfie with person met at property :</label><br />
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
    )
}



